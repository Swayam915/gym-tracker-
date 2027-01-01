"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, List, Moon, Plus } from "lucide-react";
import { splitCsv } from "@/lib/constants";
import { fmtDate } from "@/lib/dates";

export interface CalendarWorkoutItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  durationMin: number | null;
  muscleGroups: string;
  exercises: {
    name: string;
    primaryMuscle: string;
    sets: { weight: number; reps: number }[];
  }[];
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type ChipCategory = "push" | "pull" | "legs" | "abs" | "arms";

function chipCategory(muscle: string): ChipCategory {
  const m = muscle.toLowerCase();
  if (m === "back" || m.includes("lat")) return "pull";
  if (m === "legs" || m === "quads" || m === "hamstrings" || m === "glutes" || m === "calves") return "legs";
  if (m === "abs" || m.includes("core")) return "abs";
  if (m === "biceps" || m === "triceps" || m === "arms" || m === "forearms") return "arms";
  return "push";
}

export function CalendarView({
  workouts,
  restWeekdays,
  todayIso,
  unit,
}: {
  workouts: CalendarWorkoutItem[];
  restWeekdays: number[];
  todayIso: string;
  unit: string;
}) {
  const [initY, initM] = todayIso.split("-").map(Number);
  const [calYear, setCalYear] = useState(initY || new Date().getFullYear());
  const [calMonth, setCalMonth] = useState((initM || new Date().getMonth() + 1) - 1);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const touchStartX = useRef<number | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarWorkoutItem[]>();
    for (const w of workouts) {
      const list = map.get(w.date);
      if (list) list.push(w);
      else map.set(w.date, [w]);
    }
    return map;
  }, [workouts]);

  const restSet = useMemo(() => new Set(restWeekdays), [restWeekdays]);

  const cells = useMemo(() => {
    const firstDay = new Date(Date.UTC(calYear, calMonth, 1));
    const startOffset = (firstDay.getUTCDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(Date.UTC(calYear, calMonth + 1, 0)).getUTCDate();
    const out: ({ empty: true } | { empty: false; day: number; iso: string; dayIdx: number })[] = [];
    for (let i = 0; i < startOffset; i++) out.push({ empty: true });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const dayIdx = (new Date(Date.UTC(calYear, calMonth, d)).getUTCDay() + 6) % 7;
      out.push({ empty: false, day: d, iso, dayIdx });
    }
    while (out.length % 7 !== 0) out.push({ empty: true });
    return out;
  }, [calYear, calMonth]);

  const shiftMonth = (delta: number) => {
    let m = calMonth + delta;
    let y = calYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  const goToday = () => {
    setCalYear(initY || new Date().getFullYear());
    setCalMonth((initM || new Date().getMonth() + 1) - 1);
    setSelectedDate(todayIso);
  };

  const selectedWorkouts = byDate.get(selectedDate) ?? [];
  const selectedDayIdx = (() => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  })();
  const selectedIsRest = selectedWorkouts.length === 0 && restSet.has(selectedDayIdx);

  return (
    <div className="il-stack">
      <div
        className="cal-shell"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current == null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 52) shiftMonth(dx < 0 ? 1 : -1);
        }}
      >
        <div className="cal-topbar">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="il-icon-btn shrink-0"
              style={{ width: 32, height: 32 }}
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <span className="truncate text-[16px] font-extrabold tracking-tight sm:text-[19px]">
              {MONTH_NAMES[calMonth]} {calYear}
            </span>
            <button
              type="button"
              className="il-icon-btn shrink-0"
              style={{ width: 32, height: 32 }}
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={goToday}>
              Today
            </button>
            <Link href="/workouts" className="btn btn-secondary btn-sm">
              <List className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">History List</span>
              <span className="sm:hidden">History</span>
            </Link>
          </div>
        </div>

        <div className="cal-weekdays">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="cal-weekday">
              {d}
            </div>
          ))}
        </div>

        <div className="cal-grid">
          {cells.map((c, idx) => {
            if (c.empty) return <div key={`empty-${idx}`} className="cal-cell outside" aria-hidden />;

            const dayWorkouts = byDate.get(c.iso) ?? [];
            const allExercises = dayWorkouts.flatMap((w) => w.exercises);
            const isToday = c.iso === todayIso;
            const isSelected = c.iso === selectedDate;
            const isRest = dayWorkouts.length === 0 && restSet.has(c.dayIdx);
            const shown = allExercises.slice(0, 3);
            const more = allExercises.length - shown.length;
            const uniqueCats = [...new Set(allExercises.map((ex) => chipCategory(ex.primaryMuscle)))];

            return (
              <button
                key={c.iso}
                type="button"
                onClick={() => setSelectedDate(c.iso)}
                className={`cal-cell ${isToday ? "is-today" : ""} ${isSelected ? "selected" : ""}`}
                aria-label={`${c.iso}: ${dayWorkouts.length} workout(s)`}
                aria-pressed={isSelected}
              >
                <div className="cal-day-num">
                  <span className={isToday ? "today-pill" : ""}>{c.day}</span>
                </div>
                {allExercises.length > 0 ? (
                  <>
                    {/* Mobile (<640px): crisp muscle color dots */}
                    <div className="cal-dots" aria-hidden="true">
                      {uniqueCats.map((cat) => (
                        <span key={`${c.iso}-dot-${cat}`} className={`cal-dot dot-${cat}`} />
                      ))}
                    </div>
                    {/* Desktop/Tablet (>=640px): detailed exercise chips */}
                    <div className="cal-chips-desktop">
                      {shown.map((ex, eIdx) => (
                        <div key={`${c.iso}-${eIdx}`} className={`cal-chip ${chipCategory(ex.primaryMuscle)}`}>
                          <span className="truncate">{ex.name}</span>
                          <span className="sets-tag shrink-0">·{ex.sets.length}s</span>
                        </div>
                      ))}
                      {more > 0 && <div className="cal-more">+{more} more</div>}
                    </div>
                  </>
                ) : isRest ? (
                  <div className="cal-rest">
                    <Moon className="h-3 w-3" aria-hidden />
                    <span className="cal-rest-label">Rest</span>
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="cal-legend">
          <div className="cal-legend-items">
            <span className="cal-legend-item">
              <span className="cal-dot dot-push" aria-hidden />
              <span>Push</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot dot-pull" aria-hidden />
              <span>Pull</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot dot-legs" aria-hidden />
              <span>Legs</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot dot-arms" aria-hidden />
              <span>Arms</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot dot-abs" aria-hidden />
              <span>Abs</span>
            </span>
            <span className="cal-legend-item">
              <Moon className="h-3 w-3" style={{ color: "var(--text-muted)" }} aria-hidden />
              <span>Rest</span>
            </span>
          </div>
          <span className="text-[11px] sm:hidden" style={{ color: "var(--text-muted)" }}>
            Swipe month
          </span>
        </div>
      </div>

      {/* Selected Date Details */}
      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold">{fmtDate(selectedDate, true)}</span>
          {selectedWorkouts.length > 0 ? (
            <span className="il-badge badge-green">
              <Check className="h-3 w-3" aria-hidden /> Completed ({selectedWorkouts.length})
            </span>
          ) : (
            <span className="il-badge badge-blue">
              <Moon className="h-3 w-3" aria-hidden /> {selectedIsRest ? "Scheduled Rest Day" : "Rest / No Log"}
            </span>
          )}
        </div>

        {selectedWorkouts.length > 0 ? (
          <div className="flex flex-col gap-4">
            {selectedWorkouts.map((wk) => (
              <div key={wk.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-base font-bold">
                    {wk.name || splitCsv(wk.muscleGroups).join(", ") || "Workout"}
                    {wk.durationMin ? ` · ${wk.durationMin} min` : ""}
                  </div>
                  <Link href={`/workouts/${wk.id}`} className="btn btn-secondary btn-sm">
                    Open / Edit Workout <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
                <div className="il-grid-3">
                  {wk.exercises.map((ex, i) => (
                    <div
                      key={`${wk.id}-ex-${i}`}
                      className="min-w-0 rounded-lg p-2.5"
                      style={{
                        background: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="truncate text-[14px]">{ex.name}</strong>
                        <span className={`cal-dot dot-${chipCategory(ex.primaryMuscle)} shrink-0`} aria-hidden />
                      </div>
                      <div className="mt-1 space-y-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                        {ex.sets.map((s, si) => (
                          <div key={si}>
                            Set {si + 1}: {s.weight} {unit} × {s.reps}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {selectedIsRest
                ? "Active recovery & mobility planned. You can still log a custom session for this date."
                : "No workout logged on this date. Tap another day or log a workout."}
            </p>
            <Link href={`/workouts/new?date=${selectedDate}`} className="btn btn-primary btn-sm">
              <Plus className="h-3.5 w-3.5" aria-hidden /> Log Workout for {fmtDate(selectedDate, false)}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
