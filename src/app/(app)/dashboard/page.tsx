import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  Dumbbell,
  Flame,
  History,
  Minus,
  Moon,
  Play,
  Plus,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { splitCsv } from "@/lib/constants";
import { fmtDate, todayStr } from "@/lib/dates";
import { formatDurationLabel } from "@/lib/analytics";
import { buildWeeklySchedule, getTodayScheduleDay, getWeekdayIndexFromIso } from "@/lib/routine-schedule";
import { analytics, routines } from "@/server/container";
import { WeeklyActivityBarChart, WeightChart, ExerciseProgress, SessionDurationChart } from "@/components/charts/Charts";
import { QuickWeightButton } from "@/components/dashboard/QuickWeightButton";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser();
  const [d, active] = await Promise.all([analytics.dashboard(user.id), routines.active(user.id)]);
  const u = user.weightUnit;
  const todayIso = todayStr();
  const todayFormatted = fmtDate(todayIso, true);
  const schedule = active ? buildWeeklySchedule(active) : [];
  const todayDay = getTodayScheduleDay(active, todayIso);
  const latestWorkout = d.recent[0] ?? null;

  const currWeight = d.currentWeight?.value ?? null;
  const prevWeight = d.prevWeight?.value ?? null;
  const weightDiff = currWeight != null && prevWeight != null ? Number((currWeight - prevWeight).toFixed(1)) : null;

  const plannedPerWeek = schedule.filter((s) => !s.rest).length || 4;
  const expected28 = plannedPerWeek * 4;
  const adherencePct = Math.min(100, Math.round((d.last28Count / Math.max(1, expected28)) * 100));
  const ringR = 38;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (adherencePct / 100) * ringCirc;

  const todayIdx = getWeekdayIndexFromIso(todayIso);
  const upcomingDays = schedule
    .filter((_, idx) => idx >= todayIdx)
    .concat(schedule.filter((_, idx) => idx < todayIdx))
    .slice(0, 2);

  const maxMuscleSets = Math.max(1, ...d.muscles.slice(0, 6).map((m) => m.value));
  const startTodayHref = todayDay?.dayId ? `/workouts/new?day=${todayDay.dayId}` : "/workouts/new";

  return (
    <div>
      {/* Page Header */}
      <div className="il-page-header">
        <div>
          <h1 className="il-page-title">Dashboard</h1>
          <p className="il-page-subtitle">
            Active plan: <strong style={{ color: "var(--accent)" }}>{active?.name ?? "No active plan"}</strong> · {todayFormatted}
          </p>
        </div>
        <Link href={startTodayHref} className="btn btn-primary">
          <Play className="h-4 w-4" aria-hidden /> Start Today&apos;s Workout
        </Link>
      </div>

      <div className="il-stack">
        {/* Today & Latest Completed Hero Strip */}
        <div className="il-grid-2">
          <div className="card card-3d flex flex-col justify-between" style={{ borderColor: "var(--accent-border)" }}>
            <div>
              <div className="il-card-title">
                <span className="inline-flex items-center gap-2">
                  <Dumbbell className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                  Today&apos;s Planned Workout
                </span>
                <span className="il-badge badge-gold">
                  {todayDay ? (
                    todayDay.rest ? (
                      <>
                        <Moon className="h-3 w-3" aria-hidden /> Rest Day
                      </>
                    ) : (
                      todayDay.label
                    )
                  ) : (
                    "Freestyle"
                  )}
                </span>
              </div>
              <div className="mb-1 text-[19px] font-extrabold">
                {todayDay
                  ? todayDay.rest
                    ? "Active Recovery & Mobility"
                    : `${todayDay.label}${todayDay.muscles.length ? ` · ${todayDay.muscles.join(", ")}` : ""}`
                  : "Create or activate a routine"}
              </div>
              <div className="mb-3 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {todayDay
                  ? todayDay.exercises.length
                    ? todayDay.exercises.map((e) => `${e.name} (${e.sets}×${e.reps})`).join(" · ")
                    : "Light stretching & hydration"
                  : "Pick an active training plan in Plans or log any custom session."}
              </div>
            </div>
            <div>
              <Link href={startTodayHref} className="btn btn-primary btn-sm">
                Open Workout Logger <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>

          <div className="card card-3d flex flex-col justify-between">
            <div>
              <div className="il-card-title">
                <span className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4" style={{ color: "var(--green-text)" }} aria-hidden />
                  Latest Completed Workout
                </span>
                {latestWorkout ? (
                  <span className="il-badge badge-green">
                    <Check className="h-3 w-3" aria-hidden /> Completed
                  </span>
                ) : (
                  <span className="il-badge badge-blue">
                    <Clock className="h-3 w-3" aria-hidden /> No Session Yet
                  </span>
                )}
              </div>
              {latestWorkout ? (
                <>
                  <div className="mb-1 text-[19px] font-extrabold">
                    {latestWorkout.name || splitCsv(latestWorkout.muscleGroups).join(", ") || "Workout"}
                  </div>
                  <div className="mb-2.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                    {fmtDate(latestWorkout.date, false)}
                    {latestWorkout.durationMin ? ` · ${latestWorkout.durationMin} min` : ""} · {latestWorkout.exercises.length} exercises
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-1 text-[19px] font-extrabold">Ready for Session #1</div>
                  <p className="mb-3 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                    Log your first workout to unlock exercise history and weekly analytics.
                  </p>
                </>
              )}
            </div>
            {latestWorkout ? (
              <div className="flex flex-wrap gap-4 text-[13.5px]">
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>Previous Weight:</span>{" "}
                  <strong>{prevWeight != null ? `${prevWeight} ${u}` : "–"}</strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-secondary)" }}>Current Weight:</span>{" "}
                  <strong style={{ color: "var(--accent)" }}>{currWeight != null ? `${currWeight} ${u}` : "–"}</strong>
                </div>
              </div>
            ) : (
              <div>
                <Link href="/workouts/new" className="btn btn-secondary btn-sm">
                  <Plus className="h-3.5 w-3.5" aria-hidden /> Log First Workout
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* 4 Equal-Height Aligned KPI Cards */}
        <div className="il-grid-4">
          <div className="card card-3d flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                <Scale className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
                <span>Current Body Weight</span>
              </div>
              <div className="my-1 text-[24px] font-extrabold">
                {currWeight != null ? `${currWeight} ${u}` : "–"}
              </div>
              <div
                className="flex items-center gap-1 text-[12px]"
                style={{
                  color:
                    weightDiff == null
                      ? "var(--text-secondary)"
                      : weightDiff <= 0
                        ? "var(--green-text)"
                        : "var(--accent)",
                }}
              >
                {weightDiff == null ? (
                  "Log entries to compare"
                ) : (
                  <>
                    {weightDiff > 0 ? (
                      <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : weightDiff < 0 ? (
                      <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : (
                      <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    )}
                    <span>
                      {weightDiff > 0 ? `+${weightDiff}` : weightDiff} {u} vs earlier
                    </span>
                  </>
                )}
              </div>
            </div>
            <QuickWeightButton currentWeight={currWeight} todayIso={todayIso} unit={u} />
          </div>

          <div className="card card-3d flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                <Flame className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
                <span>Consistency &amp; Streak</span>
              </div>
              <div className="my-1 text-[24px] font-extrabold">
                {d.streak} {d.streak === 1 ? "Day" : "Days"}
              </div>
              <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                Weekly: {d.weekCount} / {plannedPerWeek} · Monthly: {d.monthCount}
              </div>
            </div>
          </div>

          <div className="card card-3d flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                <Dumbbell className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
                <span>Total Workouts</span>
              </div>
              <div className="my-1 text-[24px] font-extrabold">{d.totalWorkouts}</div>
              <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                All-time logged sessions
              </div>
            </div>
          </div>

          <div className="card card-3d flex items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                <Target className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
                <span>Completion</span>
              </div>
              <div className="mt-1 text-[23px] font-extrabold">{adherencePct}%</div>
              <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                Plan adherence
              </div>
            </div>
            <div className="ring-wrap">
              <svg viewBox="0 0 96 96" width="76" height="76" aria-label={`Plan adherence ${adherencePct}%`}>
                <circle cx="48" cy="48" r={ringR} fill="none" stroke="var(--bg-pill)" strokeWidth="8" />
                <defs>
                  <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent)" />
                    <stop offset="100%" stopColor="var(--accent-2)" />
                  </linearGradient>
                </defs>
                <circle
                  cx="48"
                  cy="48"
                  r={ringR}
                  fill="none"
                  stroke="url(#ring-grad)"
                  strokeWidth="8"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 48 48)"
                />
              </svg>
              <div className="ring-center">{adherencePct}%</div>
            </div>
          </div>
        </div>

        {/* Body Weight Progression & Weekly Workout Activity */}
        <div className="il-grid-2">
          <section className="card min-w-0" aria-labelledby="wt-heading">
            <div className="il-card-title">
              <span id="wt-heading" className="inline-flex items-center gap-2">
                <Scale className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                Body Weight Progression
              </span>
              <span className="text-xs font-normal" style={{ color: "var(--text-secondary)" }}>
                {u}
              </span>
            </div>
            <WeightChart data={d.weightSeries} unit={u} />
          </section>

          <section className="card min-w-0" aria-labelledby="wa-heading">
            <div className="il-card-title">
              <span id="wa-heading" className="inline-flex items-center gap-2">
                <BarChart3 className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                Weekly Workout Activity
              </span>
            </div>
            <WeeklyActivityBarChart data={d.weeklyBars} />
          </section>
        </div>

        {/* Muscle Group Distribution & Recent History + Upcoming */}
        <div className="il-grid-2">
          <section className="card min-w-0" aria-labelledby="mg-heading">
            <div className="il-card-title">
              <span id="mg-heading" className="inline-flex items-center gap-2">
                <Activity className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                Muscle Group Distribution
              </span>
              <span className="text-xs font-normal" style={{ color: "var(--text-secondary)" }}>
                Monthly sets
              </span>
            </div>
            {d.muscles.length === 0 ? (
              <p className="py-6 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
                Muscle data appears after your first workout.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {d.muscles.slice(0, 6).map((m) => (
                  <div key={m.label}>
                    <div className="mb-1 flex justify-between text-[13.5px]">
                      <span>{m.label}</span>
                      <span style={{ color: "var(--text-secondary)" }}>{m.value} sets</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(m.value / maxMuscleSets) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card min-w-0" aria-labelledby="rh-heading">
            <div className="il-card-title">
              <span id="rh-heading" className="inline-flex items-center gap-2">
                <History className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                Recent History &amp; Upcoming
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {upcomingDays.map((day) => (
                <Link
                  key={`up-${day.dayIndex}`}
                  href={day.dayId ? `/workouts/new?day=${day.dayId}` : "/workouts/new"}
                  className="flex items-center justify-between rounded-[7px] px-2.5 py-2 transition"
                  style={{
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <strong className="block truncate text-[13.5px]">
                      Upcoming · {day.dayShort}: {day.label}
                    </strong>
                    <div className="truncate text-xs" style={{ color: "var(--text-secondary)" }}>
                      {day.muscles.join(", ") || "Rest"}
                    </div>
                  </div>
                  <span className="il-badge badge-gold shrink-0">
                    <Clock className="h-3 w-3" aria-hidden /> Planned
                  </span>
                </Link>
              ))}

              {d.recent.slice(0, 3).map((w) => (
                <Link
                  key={w.id}
                  href={`/workouts/${w.id}`}
                  className="flex items-center justify-between rounded-[7px] px-2.5 py-2 transition"
                  style={{
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <strong className="block truncate text-[13.5px]">
                      {w.name || splitCsv(w.muscleGroups).join(", ") || "Workout"}
                    </strong>
                    <div className="truncate text-xs" style={{ color: "var(--text-secondary)" }}>
                      {fmtDate(w.date, false)}
                      {w.durationMin ? ` · ${w.durationMin} min` : ""}
                    </div>
                  </div>
                  <span className="il-badge badge-green shrink-0">
                    <Check className="h-3 w-3" aria-hidden /> Done
                  </span>
                </Link>
              ))}

              {d.recent.length === 0 && upcomingDays.length === 0 && (
                <p className="py-6 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
                  Nothing logged yet.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Avg Time per Session */}
        <section className="card min-w-0" aria-labelledby="dur-heading">
          <div className="il-card-title">
            <span id="dur-heading" className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
              Avg Time per Session
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {d.sessionDuration.avgMinutes != null && (
                <span className="il-badge badge-gold">
                  Avg: {formatDurationLabel(d.sessionDuration.avgMinutes)}
                </span>
              )}
              <span className="text-xs font-normal" style={{ color: "var(--text-secondary)" }}>
                {d.sessionDuration.timedSessions > 0
                  ? `${d.sessionDuration.timedSessions} session${d.sessionDuration.timedSessions === 1 ? "" : "s"} · Max 2 hrs`
                  : "Max 2 hrs per session"}
              </span>
            </div>
          </div>
          <SessionDurationChart
            buckets={d.sessionDuration.buckets}
            timedSessions={d.sessionDuration.timedSessions}
          />
        </section>

        {/* Exercise Performance Progression */}
        {Object.keys(d.progress).length > 0 && (
          <section className="card min-w-0" aria-labelledby="ep-heading">
            <div className="il-card-title">
              <span id="ep-heading" className="inline-flex items-center gap-2">
                <TrendingUp className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                Exercise Performance
              </span>
              <Link href="/analytics" className="inline-flex items-center gap-1 text-xs font-semibold hover:underline" style={{ color: "var(--accent)" }}>
                Full analytics <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
            <ExerciseProgress series={d.progress} unit={u} />
          </section>
        )}
      </div>
    </div>
  );
}
