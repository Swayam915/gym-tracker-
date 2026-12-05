import { addDays, dayStr, startOfMonth, startOfWeek, toDay } from "@/lib/dates";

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

export type RangeKey = "week" | "month" | "3m" | "year" | "custom";
export function resolveRange(key?: string, from?: string, to?: string, now = new Date()) {
  const end = toDay(dayStr(now));
  const days: Record<string, number> = { week: 7, month: 30, "3m": 90, year: 365 };
  if (key === "custom" && from && to && /^\d{4}-\d{2}-\d{2}$/.test(from + "") && /^\d{4}-\d{2}-\d{2}$/.test(to + "")) {
    const f = toDay(from), t = toDay(to);
    if (f <= t) return { key: "custom" as RangeKey, from: f, to: t };
  }
  const k = (key && key in days ? key : "month") as RangeKey;
  return { key: k, from: addDays(end, -(days[k] - 1)), to: end };
}

export const inRange = (d: Date, r: { from: Date; to: Date }) => d >= r.from && d <= r.to;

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

export function dayCounts(records: WorkoutRecord[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of records) out[dayStr(w.date)] = (out[dayStr(w.date)] ?? 0) + 1;
  return out;
}
