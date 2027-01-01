import { requireUser } from "@/lib/auth/session";
import { buildOverloadTargets, buildReadinessSummary, type AiExerciseOption } from "@/lib/ai/coach";
import { splitCsv } from "@/lib/constants";
import { addDays, todayStr, toDay } from "@/lib/dates";
import type { WorkoutRecord } from "@/lib/analytics";
import { db } from "@/server/db";
import { exercises, routines } from "@/server/container";
import { PrismaWorkoutRepository } from "@/server/repositories/workout.repository";
import { PrismaWeightRepository } from "@/server/repositories/weight.repository";
import { AiCoachClient } from "@/components/ai/AiCoachClient";

export const metadata = { title: "AI Coach" };

const workoutRepo = new PrismaWorkoutRepository(db);
const weightRepo = new PrismaWeightRepository(db);

export default async function AiCoachPage() {
  const user = await requireUser();
  const todayIso = todayStr();
  const today = toDay(todayIso);

  const [rawWorkouts, rawWeights, activePlan, lib] = await Promise.all([
    workoutRepo.listAnalytics(user.id, { from: addDays(today, -179) }),
    weightRepo.listRecent(user.id, 60),
    routines.active(user.id),
    exercises.list(user.id),
  ]);

  const records: WorkoutRecord[] = rawWorkouts.map((w) => ({
    id: w.id,
    date: w.date,
    muscleGroups: splitCsv(w.muscleGroups || ""),
    durationMin: w.durationMin,
    exercises: w.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      name: e.exercise.name,
      primaryMuscle: e.exercise.primaryMuscle,
      sets: e.sets.map((s) => ({ weight: s.weight, reps: s.reps })),
    })),
  }));

  const overloadTargets = buildOverloadTargets(records, user.weightUnit, 8);
  const readiness = buildReadinessSummary(records, rawWeights, user.weightUnit, todayIso);
  const exerciseCatalog: AiExerciseOption[] = lib.map((e) => ({
    id: e.id,
    name: e.name,
    primaryMuscle: e.primaryMuscle,
    secondaryMuscles: e.secondaryMuscles,
    equipment: e.equipment,
  }));

  const initialCitations = [
    ...(activePlan ? [`Plan: ${activePlan.name}`] : []),
    `${records.length} logged workout${records.length === 1 ? "" : "s"}`,
    ...(rawWeights.length > 0 ? [`${rawWeights.length} weigh-in${rawWeights.length === 1 ? "" : "s"}`] : []),
  ];

  return (
    <AiCoachClient
      unit={user.weightUnit}
      aiConfigured={Boolean(process.env.GEMINI_API_KEY?.trim())}
      activePlanName={activePlan?.name ?? null}
      overloadTargets={overloadTargets}
      readiness={readiness}
      exercises={exerciseCatalog}
      initialCitations={initialCitations}
    />
  );
}
