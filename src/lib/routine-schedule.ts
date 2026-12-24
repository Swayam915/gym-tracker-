import { splitCsv } from "@/lib/constants";

const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

interface ScheduleExerciseItem {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  targetWeight: number | null;
}

export interface NormalizedScheduleDay {
  dayIndex: number; // 0 = Mon .. 6 = Sun
  dayShort: string;
  dayId: string | null;
  label: string;
  muscles: string[];
  rest: boolean;
  exercises: ScheduleExerciseItem[];
}

export interface RoutineLike {
  id: string;
  name: string;
  type: string;
  days: {
    id: string;
    name: string;
    muscleGroups: string;
    exercises: {
      exerciseId: string;
      targetSets: number;
      targetReps: string;
      targetWeight: number | null;
      exercise: { name: string; primaryMuscle?: string };
    }[];
  }[];
}

function toScheduleDay(
  dayIndex: number,
  source?: RoutineLike["days"][number] | null
): NormalizedScheduleDay {
  const dayShort = WEEKDAYS_SHORT[dayIndex] ?? "Mon";
  if (!source || source.exercises.length === 0 || /^rest/i.test(source.name.trim())) {
    return {
      dayIndex,
      dayShort,
      dayId: source?.id ?? null,
      label: "Rest",
      muscles: [],
      rest: true,
      exercises: [],
    };
  }
  return {
    dayIndex,
    dayShort,
    dayId: source.id,
    label: source.name,
    muscles: splitCsv(source.muscleGroups),
    rest: false,
    exercises: source.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      name: e.exercise.name,
      sets: e.targetSets,
      reps: e.targetReps,
      targetWeight: e.targetWeight,
    })),
  };
}

/** Map any user routine into a Mon-Sun 7-day weekly schedule without mutating DB models. */
export function buildWeeklySchedule(routine: RoutineLike): NormalizedScheduleDay[] {
  const days = routine.days;
  if (days.length === 0) {
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, null));
  }

  if (days.length >= 7) {
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, days[i]));
  }

  // Push / Pull / Legs 3-day definition runs twice per week (Mon-Sat, Sun rest)
  const isPpl =
    routine.type === "PPL" ||
    (days.length === 3 &&
      days.some((d) => /push/i.test(d.name)) &&
      days.some((d) => /pull/i.test(d.name)));

  if (isPpl && days.length === 3) {
    const map = [0, 1, 2, 0, 1, 2, -1];
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, map[i] >= 0 ? days[map[i]] : null));
  }

  if (days.length === 6) {
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, i < 6 ? days[i] : null));
  }

  if (days.length === 5) {
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, i < 5 ? days[i] : null));
  }

  if (days.length === 4) {
    // Upper/Lower 4-day classic split: Mon, Tue, [Rest], Thu, Fri, [Rest], [Rest]
    const map = [0, 1, -1, 2, 3, -1, -1];
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, map[i] >= 0 ? days[map[i]] : null));
  }

  if (days.length === 3) {
    // 3-day full body: Mon, [Rest], Wed, [Rest], Fri, [Rest], [Rest]
    const map = [0, -1, 1, -1, 2, -1, -1];
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, map[i] >= 0 ? days[map[i]] : null));
  }

  if (days.length === 2) {
    const map = [0, -1, 1, -1, 0, -1, -1];
    return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, map[i] >= 0 ? days[map[i]] : null));
  }

  // 1-day fallback: alternate work / rest
  return WEEKDAYS_SHORT.map((_, i) => toScheduleDay(i, i % 2 === 0 ? days[0] : null));
}

export function getWeekdayIndexFromIso(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
  return (utcDay + 6) % 7; // Mon=0..Sun=6
}

export function getTodayScheduleDay(routine: RoutineLike | null | undefined, todayIso: string): NormalizedScheduleDay | null {
  if (!routine) return null;
  const schedule = buildWeeklySchedule(routine);
  const idx = getWeekdayIndexFromIso(todayIso);
  return schedule[idx] ?? schedule[0] ?? null;
}
