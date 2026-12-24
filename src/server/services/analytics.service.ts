import { addDays, dayStr, startOfMonth, startOfWeek, todayStr, toDay } from "@/lib/dates";
import { splitCsv } from "@/lib/constants";
import * as A from "@/lib/analytics";
import type { IWorkoutRepository, WorkoutAnalyticsRow, WorkoutPrRow } from "../repositories/workout.repository";
import type { IWeightRepository } from "../repositories/weight.repository";

const toRecord = (w: WorkoutAnalyticsRow): A.WorkoutRecord => ({
  id: w.id, date: w.date, muscleGroups: splitCsv(w.muscleGroups || ""), durationMin: w.durationMin,
  exercises: w.exercises.map((e) => ({ exerciseId: e.exerciseId, name: e.exercise.name, primaryMuscle: e.exercise.primaryMuscle, sets: e.sets.map((s) => ({ weight: s.weight, reps: s.reps })) })),
});

const toPrRecord = (w: WorkoutPrRow): A.WorkoutRecord => ({
  id: "", date: w.date, muscleGroups: [], durationMin: null,
  exercises: w.exercises.map((e) => ({ exerciseId: e.exerciseId, name: e.exercise.name, primaryMuscle: "", sets: e.sets.map((s) => ({ weight: s.weight, reps: s.reps })) })),
});

export class AnalyticsService {
  constructor(private workouts: IWorkoutRepository, private weights: IWeightRepository) {}

  async dashboard(userId: string) {
    const now = new Date();
    const today = toDay(todayStr());
    const [raw180d, allDates, weights] = await Promise.all([
      this.workouts.listAnalytics(userId, { from: addDays(today, -179) }),
      this.workouts.listDates(userId),
      this.weights.listRecent(userId, 90),
    ]);
    const recentRecords = raw180d.map(toRecord);
    const latest = weights[weights.length - 1] ?? null;
    const prevWeight = weights.length >= 2 ? weights[weights.length - 2] : null;
    const weekStart = startOfWeek(now);
    const monthStart = startOfMonth(now);
    const last28Start = addDays(today, -27);
    const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const weekCounts = Array.from({ length: 7 }, (_, i) => {
      const targetStr = dayStr(addDays(weekStart, i));
      const done = allDates.some((w) => dayStr(w.date) === targetStr) ? 1 : 0;
      return { label: weekDays[i], workouts: done };
    });
    return {
      currentWeight: latest && { value: latest.weight, date: latest.date },
      prevWeight: prevWeight && { value: prevWeight.weight, date: prevWeight.date },
      weekCount: allDates.filter((w) => w.date >= weekStart).length,
      monthCount: allDates.filter((w) => w.date >= monthStart).length,
      last28Count: allDates.filter((w) => w.date >= last28Start).length,
      weeklyBars: weekCounts,
      sessionDuration: A.sessionDurationStats(raw180d.map((w) => w.durationMin)),
      streak: A.currentStreak(allDates.map((w) => dayStr(w.date)), dayStr(today)),
      muscles: A.muscleDistribution(recentRecords.filter((w) => w.date >= addDays(today, -29))),
      recent: [...raw180d].reverse().slice(0, 5),
      weightSeries: weights.slice(-60).map((w) => ({ date: dayStr(w.date), weight: w.weight })),
      progress: A.topSeries(A.exerciseSeries(recentRecords)),
      totalWorkouts: allDates.length,
    };
  }

  async report(userId: string, range: { from: Date; to: Date }) {
    const [rawInRange, prRows, weights] = await Promise.all([
      this.workouts.listAnalytics(userId, range),
      this.workouts.listPersonalRecords(userId),
      this.weights.listRange(userId, range.from, range.to),
    ]);
    const inR = rawInRange.map(toRecord);
    return {
      weightSeries: weights.map((w) => ({ date: dayStr(w.date), weight: w.weight })),
      byWeek: A.bucketWorkouts(inR, "week"),
      byMonth: A.bucketWorkouts(inR, "month"),
      volumeSeries: inR.map((w) => ({ date: dayStr(w.date), volume: A.workoutVolume(w) })),
      muscles: A.muscleDistribution(inR),
      progress: A.topSeries(A.exerciseSeries(inR), 25),
      records: A.personalRecords(prRows.map(toPrRecord)), // all-time
      totals: { workouts: inR.length, volume: inR.reduce((a, w) => a + A.workoutVolume(w), 0), sets: inR.reduce((a, w) => a + A.workoutSetCount(w), 0) },
    };
  }
}
