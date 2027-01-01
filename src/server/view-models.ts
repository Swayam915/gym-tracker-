// Shapes server data into plain props for client components.
import { splitCsv } from "@/lib/constants";
import { exercises, routines } from "./container";
import type { DayOption } from "@/components/forms/WorkoutForm";

export async function loadFormOptions(userId: string) {
  const [lib, rs] = await Promise.all([exercises.list(userId), routines.list(userId)]);
  const days: DayOption[] = rs.flatMap((r) => r.days.map((d) => ({
    id: d.id, routineName: r.name, active: r.isActive, name: d.name, muscleGroups: splitCsv(d.muscleGroups),
    exercises: d.exercises.map((e) => ({ exerciseId: e.exerciseId, name: e.exercise.name, targetSets: e.targetSets, targetReps: e.targetReps, targetWeight: e.targetWeight })),
  })));
  return { options: lib.map((e) => ({ id: e.id, name: e.name, primaryMuscle: e.primaryMuscle, equipment: e.equipment })), days };
}
