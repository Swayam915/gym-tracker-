import type { RoutineType } from "@/lib/constants";
type Ex = [name: string, sets: number, reps: string];
export type StarterRoutine = { name: string; type: RoutineType; days: { name: string; muscleGroups: string[]; exercises: Ex[] }[] };

export const STARTER_ROUTINES: StarterRoutine[] = [
  {
    name: "Push / Pull / Legs", type: "PPL",
    days: [
      { name: "Push", muscleGroups: ["Chest", "Shoulders", "Triceps"], exercises: [
        ["Barbell Bench Press", 4, "6-8"], ["Overhead Press", 3, "8-10"], ["Incline Dumbbell Press", 3, "8-12"],
        ["Lateral Raise", 3, "12-15"], ["Triceps Pushdown", 3, "10-12"], ["Overhead Triceps Extension", 3, "10-12"]] },
      { name: "Pull", muscleGroups: ["Back", "Biceps"], exercises: [
        ["Deadlift", 3, "5"], ["Pull-Up", 3, "6-10"], ["Barbell Row", 3, "8-10"], ["Seated Cable Row", 3, "10-12"],
        ["Face Pull", 3, "12-15"], ["Barbell Curl", 3, "8-12"], ["Hammer Curl", 3, "10-12"]] },
      { name: "Legs", muscleGroups: ["Quads", "Hamstrings", "Glutes", "Calves", "Abs"], exercises: [
        ["Back Squat", 4, "6-8"], ["Romanian Deadlift", 3, "8-10"], ["Leg Press", 3, "10-12"], ["Leg Curl", 3, "10-12"],
        ["Standing Calf Raise", 4, "12-15"], ["Hanging Leg Raise", 3, "10-15"]] },
    ],
  },
  {
    name: "Bro Split", type: "BRO_SPLIT",
    days: [
      { name: "Chest", muscleGroups: ["Chest"], exercises: [
        ["Barbell Bench Press", 4, "6-8"], ["Incline Dumbbell Press", 3, "8-12"], ["Cable Fly", 3, "12-15"], ["Dips", 3, "8-12"]] },
      { name: "Back", muscleGroups: ["Back"], exercises: [
        ["Deadlift", 3, "5"], ["Lat Pulldown", 3, "8-12"], ["Barbell Row", 3, "8-10"], ["One-Arm Dumbbell Row", 3, "10-12"]] },
      { name: "Shoulders", muscleGroups: ["Shoulders"], exercises: [
        ["Overhead Press", 4, "6-8"], ["Lateral Raise", 4, "12-15"], ["Rear Delt Fly", 3, "12-15"], ["Face Pull", 3, "12-15"]] },
      { name: "Arms", muscleGroups: ["Biceps", "Triceps"], exercises: [
        ["Barbell Curl", 3, "8-12"], ["Skull Crusher", 3, "8-12"], ["Hammer Curl", 3, "10-12"], ["Triceps Pushdown", 3, "10-12"]] },
      { name: "Legs", muscleGroups: ["Quads", "Hamstrings", "Glutes", "Calves"], exercises: [
        ["Back Squat", 4, "6-8"], ["Romanian Deadlift", 3, "8-10"], ["Leg Press", 3, "10-12"], ["Leg Extension", 3, "12-15"], ["Standing Calf Raise", 4, "12-15"]] },
    ],
  },
];
