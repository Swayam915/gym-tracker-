import { addDays, dayStr, startOfMonth, startOfWeek, toDay } from "@/lib/dates";
import { isValidIsoDate } from "@/lib/validation/schemas";

export type WorkoutRecord = {
  id: string;
  date: Date;
  muscleGroups: string[];
  durationMin: number | null;
  exercises: { exerciseId: string; name: string; primaryMuscle: string; sets: { weight: number; reps: number }[] }[];
};

export const setVolume = (s: { weight: number; reps: number }) => s.weight * s.reps;
export const workoutVolume = (w: WorkoutRecord) =>
  w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0);
export const workoutSetCount = (w: WorkoutRecord) => w.exercises.reduce((a, e) => a + e.sets.length, 0);

/** Streak = sessions in a row with at most one rest day between them, still alive if last session was ≤2 days ago. */
export function currentStreak(days: string[], today: string): number {
  const uniq = [...new Set(days)].sort().reverse();
  if (!uniq.length) return 0;
  const gap = (a: string, b: string) => Math.round((toDay(a).getTime() - toDay(b).getTime()) / 86_400_000);
  if (gap(today, uniq[0]) > 2) return 0;
  let n = 1;
  for (let i = 1; i < uniq.length && gap(uniq[i - 1], uniq[i]) <= 2; i++) n++;
  return n;
}

/** Change between the latest entry and the last entry recorded on/before (latest − daysAgo). null if no baseline. */
export function weightChange(entries: { date: Date; weight: number }[], daysAgo: number): number | null {
  if (entries.length < 2) return null;
  const sorted = [...entries].sort((a, b) => a.date.getTime() - b.date.getTime());
  const latest = sorted[sorted.length - 1];
  const cutoff = addDays(latest.date, -daysAgo).getTime();
  const base = [...sorted].reverse().find((e) => e !== latest && e.date.getTime() <= cutoff);
  return base ? Math.round((latest.weight - base.weight) * 10) / 10 : null;
}

type RangeKey = "week" | "month" | "3m" | "year" | "custom";
const MAX_CUSTOM_RANGE_DAYS = 366 * 5;
export function resolveRange(key?: string, from?: string, to?: string, now = new Date()) {
  const end = toDay(dayStr(now));
  const days: Record<string, number> = { week: 7, month: 30, "3m": 90, year: 365 };
  if (key === "custom" && typeof from === "string" && typeof to === "string" && isValidIsoDate(from) && isValidIsoDate(to)) {
    const f = toDay(from), t = toDay(to);
    const spanDays = Math.round((t.getTime() - f.getTime()) / 86_400_000);
    if (f <= t && spanDays <= MAX_CUSTOM_RANGE_DAYS) return { key: "custom" as RangeKey, from: f, to: t };
  }
  const k = (key && key in days ? key : "month") as RangeKey;
  return { key: k, from: addDays(end, -(days[k] - 1)), to: end };
}

export function bucketWorkouts(records: WorkoutRecord[], period: "week" | "month") {
  const map = new Map<string, { label: string; workouts: number; volume: number }>();
  for (const w of [...records].sort((a, b) => a.date.getTime() - b.date.getTime())) {
    const key = period === "week" ? dayStr(startOfWeek(w.date)) : dayStr(startOfMonth(w.date)).slice(0, 7);
    const b = map.get(key) ?? { label: key, workouts: 0, volume: 0 };
    b.workouts++;
    b.volume += workoutVolume(w);
    map.set(key, b);
  }
  return [...map.values()];
}

export function muscleDistribution(records: WorkoutRecord[]) {
  const sets = new Map<string, number>();
  for (const w of records) for (const e of w.exercises) sets.set(e.primaryMuscle, (sets.get(e.primaryMuscle) ?? 0) + e.sets.length);
  return [...sets.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export type ProgressPoint = { date: string; volume: number; maxWeight: number; maxReps: number };
export function exerciseSeries(records: WorkoutRecord[]): Record<string, ProgressPoint[]> {
  const out: Record<string, ProgressPoint[]> = {};
  for (const w of [...records].sort((a, b) => a.date.getTime() - b.date.getTime())) {
    for (const e of w.exercises) {
      const sets = e.sets;
      (out[e.name] ??= []).push({
        date: dayStr(w.date),
        volume: sets.reduce((a, s) => a + setVolume(s), 0),
        maxWeight: Math.max(0, ...sets.map((s) => s.weight)),
        maxReps: Math.max(0, ...sets.map((s) => s.reps)),
      });
    }
  }
  return out;
}

/** Most-logged exercises first, capped so the payload sent to the browser stays small. */
export function topSeries(series: Record<string, ProgressPoint[]>, limit = 12) {
  return Object.fromEntries(Object.entries(series).sort((a, b) => b[1].length - a[1].length).slice(0, limit));
}

export function personalRecords(records: WorkoutRecord[]) {
  const best = new Map<string, { name: string; maxWeight: number; weightDate: string; maxReps: number; repsDate: string; bestSet: string }>();
  for (const w of records) {
    for (const e of w.exercises) {
      const r = best.get(e.exerciseId) ?? { name: e.name, maxWeight: 0, weightDate: "", maxReps: 0, repsDate: "", bestSet: "" };
      for (const s of e.sets) {
        if (s.weight > r.maxWeight || (s.weight === r.maxWeight && !r.weightDate)) { r.maxWeight = s.weight; r.weightDate = dayStr(w.date); r.bestSet = `${s.weight} × ${s.reps}`; }
        if (s.reps > r.maxReps) { r.maxReps = s.reps; r.repsDate = dayStr(w.date); }
      }
      best.set(e.exerciseId, r);
    }
  }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const SESSION_DURATION_MAX_MIN = 120;

export interface DurationBucket {
  key: string;
  label: string;
  sessions: number;
  sharePct: number;
  isAvgBucket: boolean;
}

export const DURATION_RANGES: readonly {
  key: string;
  label: string;
  min: number;
  max: number;
  midpointMin: number;
}[] = [
  { key: "lt30", label: "< 30 mins", min: 1, max: 29, midpointMin: 25 },
  { key: "30-45", label: "30–45 mins", min: 30, max: 44, midpointMin: 38 },
  { key: "45-60", label: "45–60 mins", min: 45, max: 59, midpointMin: 52 },
  { key: "60-75", label: "1hr – 1hr 15m", min: 60, max: 74, midpointMin: 68 },
  { key: "75-90", label: "1hr 15m – 1hr 30m", min: 75, max: 89, midpointMin: 82 },
  { key: "90-120", label: "1hr 30m – 2hr", min: 90, max: SESSION_DURATION_MAX_MIN, midpointMin: 105 },
];

export function formatDurationLabel(mins: number): string {
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"}`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (rem === 0) return `${hrs} hr${hrs === 1 ? "" : "s"}`;
  return `${hrs}hr ${rem}m`;
}

export function sessionDurationStats(durations: (number | null | undefined)[]): {
  avgMinutes: number | null;
  timedSessions: number;
  buckets: DurationBucket[];
} {
  const valid = durations.filter(
    (d): d is number => typeof d === "number" && Number.isFinite(d) && d >= 1 && d <= SESSION_DURATION_MAX_MIN,
  );
  const timedSessions = valid.length;
  const avgMinutes = timedSessions > 0 ? Math.round(valid.reduce((a, b) => a + b, 0) / timedSessions) : null;
  const counts = new Map<string, number>(DURATION_RANGES.map((b) => [b.key, 0]));
  for (const m of valid) {
    const bucket = DURATION_RANGES.find((b) => m >= b.min && m <= b.max);
    if (bucket) counts.set(bucket.key, (counts.get(bucket.key) ?? 0) + 1);
  }
  const avgKey = avgMinutes != null ? DURATION_RANGES.find((b) => avgMinutes >= b.min && avgMinutes <= b.max)?.key : undefined;
  return {
    avgMinutes,
    timedSessions,
    buckets: DURATION_RANGES.map((b) => {
      const sessions = counts.get(b.key) ?? 0;
      return {
        key: b.key,
        label: b.label,
        sessions,
        sharePct: timedSessions > 0 ? Math.round((sessions / timedSessions) * 100) : 0,
        isAvgBucket: b.key === avgKey,
      };
    }),
  };
}
