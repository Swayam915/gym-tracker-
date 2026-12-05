export const MUSCLE_GROUPS = [
  "Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads",
  "Hamstrings", "Glutes", "Calves", "Abs", "Cardio",
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const EQUIPMENT = [
  "Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Kettlebell", "Band", "Cardio Machine", "Other",
] as const;

export const ROUTINE_TYPES = ["PPL", "BRO_SPLIT", "CUSTOM"] as const;
export type RoutineType = (typeof ROUTINE_TYPES)[number];
export const ROUTINE_TYPE_LABEL: Record<RoutineType, string> = {
  PPL: "Push / Pull / Legs", BRO_SPLIT: "Bro split", CUSTOM: "Custom",
};

export const splitCsv = (s: string | null | undefined): string[] => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []);
export const joinCsv = (a: readonly string[]): string => a.join(",");
