"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronUp, Loader2, Moon, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { MUSCLE_GROUPS } from "@/lib/constants";
import { DURATION_RANGES } from "@/lib/analytics";
import type { NormalizedScheduleDay } from "@/lib/routine-schedule";
import { uid } from "@/lib/uid";
import { deleteWorkout, saveWorkout } from "@/server/actions/workout.actions";
import { DatePicker } from "@/components/ui/DatePicker";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ExercisePicker, MuscleChips, type ExerciseOption } from "./ExercisePicker";

type SetDraft = { key: string; weight: string; reps: string; done?: boolean };
type ExDraft = { key: string; exerciseId: string; name: string; targetReps?: string; sets: SetDraft[] };
export type WorkoutDraft = { id?: string; date: string; name: string; muscleGroups: string[]; durationMin: string; notes: string; exercises: ExDraft[] };
export type DayOption = {
  id: string;
  routineName: string;
  active: boolean;
  name: string;
  muscleGroups: string[];
  exercises: { exerciseId: string; name: string; targetSets: number; targetReps: string; targetWeight: number | null }[];
};

const blankSet = (weight = "", reps = ""): SetDraft => ({ key: uid(), weight, reps, done: false });
const localToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export function WorkoutForm({
  exercises,
  days,
  initial,
  initialDate,
  initialDayId,
  activePlanName,
  todayPlanDay,
  unit,
}: {
  exercises: ExerciseOption[];
  days: DayOption[];
  initial?: WorkoutDraft;
  initialDate?: string;
  initialDayId?: string;
  activePlanName?: string | null;
  todayPlanDay?: NormalizedScheduleDay | null;
  unit: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [d, setD] = useState<WorkoutDraft>(initial ?? { date: initialDate ?? "", name: "", muscleGroups: [], durationMin: "", notes: "", exercises: [] });
  const [dayId, setDayId] = useState(initialDayId ?? "");
  const [isRestDay, setIsRestDay] = useState(Boolean(!initial && !initialDayId && todayPlanDay?.rest));
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const applyDay = (id: string) => {
    setDayId(id);
    setIsRestDay(false);
    setDropdownOpen(false);
    const day = days.find((x) => x.id === id);
    if (!day) return;
    setD((p) => ({
      ...p,
      name: day.name,
      muscleGroups: day.muscleGroups,
      exercises: day.exercises.map((e) => ({
        key: uid(),
        exerciseId: e.exerciseId,
        name: e.name,
        targetReps: e.targetReps,
        sets: Array.from({ length: e.targetSets }, () =>
          blankSet(e.targetWeight != null ? String(e.targetWeight) : "", "")
        ),
      })),
    }));
  };

  const applyRestDay = () => {
    setDayId("");
    setIsRestDay(true);
    setDropdownOpen(false);
    setD((p) => ({ ...p, name: "Rest Day", muscleGroups: [], exercises: [] }));
  };

  const resetToTodayPlan = () => {
    if (todayPlanDay?.dayId && !todayPlanDay.rest) {
      applyDay(todayPlanDay.dayId);
    } else if (todayPlanDay?.rest) {
      applyRestDay();
    } else {
      setDayId("");
      setIsRestDay(false);
      setD((p) => ({ ...p, name: "", muscleGroups: [], exercises: [] }));
    }
  };

  useEffect(() => {
    if (!initial) {
      setD((p) => (p.date ? p : { ...p, date: initialDate || localToday() }));
      if (initialDayId) applyDay(initialDayId);
      else if (todayPlanDay?.rest) setD((p) => ({ ...p, date: p.date || initialDate || localToday(), name: "Rest Day" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onDocClick = (ev: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(ev.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [dropdownOpen]);

  const patchEx = (key: string, fn: (e: ExDraft) => ExDraft) =>
    setD((p) => ({ ...p, exercises: p.exercises.map((e) => (e.key === key ? fn(e) : e)) }));

  const patchSet = (ek: string, sk: string, patch: Partial<SetDraft>) =>
    patchEx(ek, (e) => ({ ...e, sets: e.sets.map((s) => (s.key === sk ? { ...s, ...patch } : s)) }));

  const move = (i: number, dir: -1 | 1) =>
    setD((p) => {
      const a = [...p.exercises];
      const j = i + dir;
      if (j < 0 || j >= a.length) return p;
      [a[i], a[j]] = [a[j], a[i]];
      return { ...p, exercises: a };
    });

  let totalSets = 0;
  let doneSets = 0;
  let doneVol = 0;
  d.exercises.forEach((ex) => {
    ex.sets.forEach((s) => {
      totalSets++;
      if (s.done || initial) {
        if (s.done) doneSets++;
        doneVol += (Number(s.weight) || 0) * (Number(s.reps) || 0);
      }
    });
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (d.exercises.length === 0) {
      setError("Add at least one exercise before saving your workout.");
      return;
    }
    for (const ex of d.exercises) {
      for (const s of ex.sets) {
        if (s.reps.trim() === "") return setError(`Enter reps for every set of ${ex.name}`);
      }
    }
    const parsedDur = d.durationMin ? Number(d.durationMin) : null;
    if (parsedDur != null && parsedDur > 120) {
      setError("Workout duration cannot exceed 120 minutes (2 hrs).");
      return;
    }
    const payload = {
      date: d.date,
      name: d.name,
      muscleGroups: d.muscleGroups,
      notes: d.notes,
      sourceDayId: dayId || null,
      durationMin: parsedDur,
      exercises: d.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        sets: ex.sets.map((s) => ({
          weight: s.weight === "" ? 0 : Number(s.weight),
          reps: Number(s.reps),
        })),
      })),
    };
    start(async () => {
      const res = await saveWorkout(payload, d.id);
      if (!res.ok) return setError(res.error);
      const dest = d.id ? "/workouts" : "/calendar";
      router.push(`${dest}?msg=${encodeURIComponent(res.message ?? "Workout saved")}`);
      router.refresh();
    });
  };

  const remove = () => {
    if (!d.id || !window.confirm("Delete this workout? This can't be undone.")) return;
    start(async () => {
      const res = await deleteWorkout(d.id!);
      if (!res.ok) return setError(res.error);
      router.push("/workouts?msg=Workout deleted");
      router.refresh();
    });
  };

  const activeDays = days.filter((x) => x.active);
  const currentDayOption = days.find((x) => x.id === dayId);
  const plannedDayId = todayPlanDay?.dayId ?? "";
  const isOnPlannedSchedule = Boolean(
    todayPlanDay &&
      ((todayPlanDay.rest && isRestDay) || (!todayPlanDay.rest && dayId && dayId === plannedDayId))
  );

  const initialDurNum = initial?.durationMin ? Number(initial.durationMin) : NaN;
  const durationOptions = [
    { value: "", label: "Select duration" },
    ...DURATION_RANGES.map((r) => ({
      value:
        Number.isFinite(initialDurNum) && initialDurNum >= r.min && initialDurNum <= r.max
          ? String(initialDurNum)
          : String(r.midpointMin),
      label: r.label,
    })),
  ];

  return (
    <form onSubmit={submit} className="il-stack">
      {!initial && (
        <div className="il-page-header" style={{ marginBottom: 4 }}>
          <div>
            <h1 className="il-page-title">
              {d.name || "Log Workout"}
            </h1>
            <p className="il-page-subtitle">
              Active plan: <strong style={{ color: "var(--accent)" }}>{activePlanName || "Freestyle"}</strong> ·{" "}
              {doneSets}/{totalSets} sets completed ({Math.round(doneVol)} {unit} vol)
            </p>
          </div>
          {todayPlanDay && (
            <span className={`il-badge ${isOnPlannedSchedule ? "badge-gold" : "badge-blue"}`}>
              {isOnPlannedSchedule
                ? "On Planned Schedule"
                : `Switched to ${isRestDay ? "Rest Day" : currentDayOption?.name || d.name || "Custom"}`}
            </span>
          )}
        </div>
      )}

      {/* Today's Planned Workout Hero + Change Workout Dropdown */}
      {!initial && (
        <div className="card planned-hero">
          <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2.5">
            <div>
              <div
                className="text-[12.5px] font-bold uppercase tracking-[0.06em]"
                style={{ color: "var(--accent)" }}
              >
                Today&apos;s Planned Workout
              </div>
              <h2 className="mt-0.5 text-[22px] font-extrabold">
                {todayPlanDay
                  ? todayPlanDay.rest
                    ? "Rest Day"
                    : todayPlanDay.label
                  : "Custom Workout"}
              </h2>
            </div>
            {todayPlanDay && (
              <span className="il-badge badge-gold">
                {activePlanName || "Routine"} · {todayPlanDay.dayShort}
              </span>
            )}
          </div>

          {todayPlanDay && (
            <div className="mb-3.5 flex flex-col gap-1.5 text-[14.5px]">
              <div>
                <span style={{ color: "var(--text-secondary)" }}>Muscle Groups:</span>{" "}
                <strong>
                  {todayPlanDay.rest
                    ? "Recovery & Mobility"
                    : todayPlanDay.muscles.join(", ") || "Full session"}
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--text-secondary)" }}>Scheduled Exercises:</span>{" "}
                <span>
                  {todayPlanDay.rest || todayPlanDay.exercises.length === 0
                    ? "No lifting exercises scheduled for today."
                    : todayPlanDay.exercises.map((e) => `${e.name} (${e.sets}×${e.reps})`).join(" · ")}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="change-workout-wrap" ref={dropdownRef}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setDropdownOpen((o) => !o)}
              >
                <span>Change Workout</span>
                {dropdownOpen ? <ChevronUp className="h-3.5 w-3.5" aria-hidden /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden />}
              </button>

              {dropdownOpen && (
                <div className="workout-dropdown">
                  {activeDays.length > 0 && (
                    <>
                      <div
                        className="px-2.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {activePlanName || "Active Plan"} Days
                      </div>
                      {activeDays.map((opt) => {
                        const isSel = dayId === opt.id && !isRestDay;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`workout-dropdown-item ${isSel ? "active" : ""}`}
                            onClick={() => applyDay(opt.id)}
                          >
                            <div>
                              <div
                                className="text-[13.5px] font-bold"
                                style={{ color: isSel ? "var(--accent)" : "var(--text-primary)" }}
                              >
                                {opt.name}
                              </div>
                              <div className="text-[11.5px]" style={{ color: "var(--text-secondary)" }}>
                                {opt.muscleGroups.join(", ") || "Custom"} · {opt.exercises.length} exercises
                              </div>
                            </div>
                            {isSel && <span className="il-badge badge-gold">Selected</span>}
                          </button>
                        );
                      })}
                    </>
                  )}

                  <button
                    type="button"
                    className={`workout-dropdown-item ${isRestDay ? "active" : ""}`}
                    onClick={applyRestDay}
                  >
                    <div>
                      <div
                        className="flex items-center gap-1.5 text-[13.5px] font-bold"
                        style={{ color: isRestDay ? "var(--accent)" : "var(--text-primary)" }}
                      >
                        <Moon className="h-3.5 w-3.5" aria-hidden />
                        <span>Rest Day</span>
                      </div>
                      <div className="text-[11.5px]" style={{ color: "var(--text-secondary)" }}>
                        Recovery &amp; Mobility
                      </div>
                    </div>
                    {isRestDay && <span className="il-badge badge-gold">Selected</span>}
                  </button>

                  {days.some((x) => !x.active) && (
                    <div className="mt-1.5 border-t pt-1.5" style={{ borderColor: "var(--border-subtle)" }}>
                      <div
                        className="px-2.5 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Other Plans
                      </div>
                      <div className="max-h-44 overflow-y-auto">
                        {days
                          .filter((x) => !x.active)
                          .map((opt) => {
                            const isSel = dayId === opt.id && !isRestDay;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                className={`workout-dropdown-item ${isSel ? "active" : ""}`}
                                onClick={() => applyDay(opt.id)}
                              >
                                <div className="min-w-0">
                                  <div
                                    className="truncate text-[13px] font-bold"
                                    style={{ color: isSel ? "var(--accent)" : "var(--text-primary)" }}
                                  >
                                    {opt.routineName} – {opt.name}
                                  </div>
                                  <div className="truncate text-[11.5px]" style={{ color: "var(--text-secondary)" }}>
                                    {opt.muscleGroups.join(", ") || "Custom"} · {opt.exercises.length} exercises
                                  </div>
                                </div>
                                {isSel && <span className="il-badge badge-gold">Selected</span>}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {todayPlanDay && !isOnPlannedSchedule && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetToTodayPlan}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset to Today&apos;s Plan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Session Metadata */}
      <section className="card grid gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <label htmlFor="date" className="label">
            Date
          </label>
          <DatePicker id="date" required value={d.date} onChange={(iso) => setD({ ...d, date: iso })} />
        </div>
        <div className="min-w-0">
          <label htmlFor="wname" className="label">
            Workout name (optional)
          </label>
          <input
            id="wname"
            className="input"
            maxLength={80}
            placeholder="e.g. Push Day"
            value={d.name}
            onChange={(e) => setD({ ...d, name: e.target.value })}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="dur" className="label">
            Duration
          </label>
          <SelectDropdown
            id="dur"
            value={d.durationMin}
            onChange={(val) => setD({ ...d, durationMin: val })}
            options={durationOptions}
            placeholder="Select duration"
            mutedWhenEmpty
          />
        </div>
        <div className="sm:col-span-3">
          <p className="label">Muscle groups trained</p>
          <MuscleChips options={MUSCLE_GROUPS} value={d.muscleGroups} readOnly />
        </div>
      </section>

      {/* Exercise Cards */}
      <section aria-label="Exercises" className="space-y-3.5">
        {d.exercises.length === 0 && (
          <div className="card py-7 text-center">
            <div className="mb-1 text-base font-bold">
              {isRestDay ? "Rest Day Selected" : "No exercises added yet"}
            </div>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {isRestDay
                ? "Focus on recovery, hydration, and mobility — or add an exercise below if you decide to train."
                : "Search below to add an exercise or pick a split from Change Workout above."}
            </p>
          </div>
        )}

        {d.exercises.map((ex, i) => {
          const exDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
          return (
            <div key={ex.key} className="card">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[17.5px] font-bold">{ex.name}</h3>
                    <span className={`il-badge ${exDone ? "badge-green" : "badge-gold"}`}>
                      {exDone ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden /> Completed
                        </>
                      ) : (
                        `${ex.sets.length}×${ex.targetReps ?? "sets"}`
                      )}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${ex.name} up`}
                    disabled={i === 0}
                    className="btn btn-secondary btn-sm px-2 disabled:opacity-30"
                    onClick={() => move(i, -1)}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${ex.name} down`}
                    disabled={i === d.exercises.length - 1}
                    className="btn btn-secondary btn-sm px-2 disabled:opacity-30"
                    onClick={() => move(i, 1)}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setD((p) => ({ ...p, exercises: p.exercises.filter((x) => x.key !== ex.key) }))}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                  </button>
                </div>
              </div>

              <div
                className="mt-2.5 grid grid-cols-[32px_1fr_1fr_44px_34px] items-center gap-2 text-[12.5px]"
                style={{ color: "var(--text-muted)" }}
              >
                <span className="text-center">Set</span>
                <span className="text-center">Weight ({unit})</span>
                <span className="text-center">Reps</span>
                <span className="text-center">Done</span>
                <span />
              </div>

              <div className="mt-1.5 space-y-2">
                {ex.sets.map((s, j) => (
                  <div
                    key={s.key}
                    className="grid grid-cols-[32px_1fr_1fr_44px_34px] items-center gap-2"
                  >
                    <span className="text-center text-[14px] font-bold tabular-nums" style={{ color: "var(--text-secondary)" }}>
                      {j + 1}
                    </span>
                    <input
                      aria-label={`${ex.name} set ${j + 1} weight`}
                      inputMode="decimal"
                      className="input min-h-[38px] text-center font-semibold"
                      value={s.weight}
                      onChange={(e) => patchSet(ex.key, s.key, { weight: e.target.value.replace(/[^\d.]/g, "") })}
                    />
                    <input
                      aria-label={`${ex.name} set ${j + 1} reps`}
                      inputMode="numeric"
                      className="input min-h-[38px] text-center font-semibold"
                      value={s.reps}
                      onChange={(e) => patchSet(ex.key, s.key, { reps: e.target.value.replace(/\D/g, "") })}
                    />
                    <button
                      type="button"
                      onClick={() => patchSet(ex.key, s.key, { done: !s.done })}
                      className={`set-check ${s.done ? "done" : ""}`}
                      aria-label={`Mark set ${j + 1} complete`}
                      aria-pressed={Boolean(s.done)}
                      title="Complete Set"
                    >
                      <Check className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove set ${j + 1}`}
                      disabled={ex.sets.length === 1}
                      className="btn btn-secondary btn-sm min-h-[34px] px-2 disabled:opacity-30"
                      onClick={() => patchEx(ex.key, (e) => ({ ...e, sets: e.sets.filter((x) => x.key !== s.key) }))}
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:hidden" />
                      <X className="hidden h-3.5 w-3.5 sm:block" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    patchEx(ex.key, (e) => {
                      const l = e.sets[e.sets.length - 1];
                      return { ...e, sets: [...e.sets, blankSet(l?.weight, "")] };
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Set
                </button>
              </div>
            </div>
          );
        })}

        <div className="card">
          <div className="mb-2 text-sm font-bold">Add Exercise</div>
          <ExercisePicker
            exercises={exercises}
            label="Search exercise library"
            onPick={(e) => {
              setIsRestDay(false);
              setD((p) => ({
                ...p,
                exercises: [...p.exercises, { key: uid(), exerciseId: e.id, name: e.name, sets: [blankSet()] }],
              }));
            }}
          />
        </div>
      </section>

      <section className="card">
        <label htmlFor="notes" className="label">
          Workout notes
        </label>
        <textarea
          id="notes"
          rows={2}
          maxLength={2000}
          className="input py-2"
          placeholder="How did it feel?"
          value={d.notes}
          onChange={(e) => setD({ ...d, notes: e.target.value })}
        />
      </section>

      {error && (
        <p role="alert" className="rounded-lg px-3 py-2 text-sm" style={{ background: "var(--red-soft)", color: "var(--red-text)" }}>
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={pending} className="btn btn-primary flex-1">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}{" "}
          {d.id ? "Save Changes" : "Complete Workout"}
        </button>
        {d.id ? (
          <button type="button" onClick={remove} disabled={pending} className="btn btn-danger">
            <Trash2 className="h-4 w-4" aria-hidden /> Delete Workout
          </button>
        ) : (
          <Link href="/dashboard" className="btn btn-danger">
            <X className="h-4 w-4" aria-hidden /> Cancel Workout
          </Link>
        )}
      </div>
    </form>
  );
}
