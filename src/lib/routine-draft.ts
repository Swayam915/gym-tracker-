import type { RoutineType } from "@/lib/constants";
import { uid } from "@/lib/uid";

type RoutineDraftEx = {
  key: string;
  exerciseId: string;
  name: string;
  targetSets: string;
  targetReps: string;
  targetWeight: string;
};

type RoutineDraftDay = {
  key: string;
  name: string;
  muscleGroups: string[];
  exercises: RoutineDraftEx[];
};

export type RoutineDraft = {
  id?: string;
  name: string;
  type: RoutineType;
  days: RoutineDraftDay[];
};

export function draftFromRoutine(r: {
  id: string;
  name: string;
  type: string;
  days: {
    name: string;
    muscleGroups: string;
    exercises: {
      exerciseId: string;
      targetSets: number;
      targetReps: string;
      targetWeight: number | null;
      exercise: { name: string };
    }[];
  }[];
}): RoutineDraft {
  return {
    id: r.id,
    name: r.name,
    type: r.type as RoutineType,
    days: r.days.map((d) => ({
      key: uid(),
      name: d.name,
      muscleGroups: d.muscleGroups ? d.muscleGroups.split(",") : [],
      exercises: d.exercises.map((e) => ({
        key: uid(),
        exerciseId: e.exerciseId,
        name: e.exercise.name,
        targetSets: String(e.targetSets),
        targetReps: e.targetReps,
        targetWeight: e.targetWeight != null ? String(e.targetWeight) : "",
      })),
    })),
  };
}

export function emptyDraft(): RoutineDraft {
  return {
    name: "",
    type: "CUSTOM",
    days: [{ key: uid(), name: "Day 1", muscleGroups: [], exercises: [] }],
  };
}
