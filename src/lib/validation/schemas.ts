import { z } from "zod";
import { EQUIPMENT, MUSCLE_GROUPS, ROUTINE_TYPES } from "@/lib/constants";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date");
const muscle = z.enum(MUSCLE_GROUPS);
const optText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).optional().default("");

const utf8ByteLimit = (maxBytes: number) => (val: string) => new TextEncoder().encode(val).length <= maxBytes;

export const idSchema = z.string().trim().min(1, "Missing item id");

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be 72 characters or fewer")
    .refine(utf8ByteLimit(72), "Password must be 72 bytes or fewer"),
});
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const setSchema = z.object({
  weight: z.number({ error: "Enter a weight for every set" }).min(0).max(2000),
  reps: z.number({ error: "Enter reps for every set" }).int().min(0).max(1000),
  rpe: z.number().min(1, "RPE is 1–10").max(10, "RPE is 1–10").nullable().optional(),
  notes: optText(300),
});

export const workoutSchema = z.object({
  date: day,
  name: optText(80),
  muscleGroups: z.array(muscle).max(MUSCLE_GROUPS.length),
  durationMin: z.number().int().min(1).max(1440).nullable().optional(),
  notes: optText(2000),
  sourceDayId: z.string().nullable().optional(),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().min(1),
        notes: optText(500),
        sets: z.array(setSchema).min(1, "Each exercise needs at least one set").max(50),
      }),
    )
    .min(1, "Add at least one exercise")
    .max(40),
});
export type WorkoutInput = z.infer<typeof workoutSchema>;

export const weightSchema = z.object({
  date: day,
  weight: z.coerce.number({ error: "Enter your weight" }).positive("Enter your weight").max(1000),
  note: optText(300),
});

export const routineSchema = z.object({
  name: z.string().trim().min(1, "Name your routine").max(60),
  type: z.enum(ROUTINE_TYPES),
  days: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Every day needs a name").max(60),
        muscleGroups: z.array(muscle),
        exercises: z
          .array(
            z.object({
              exerciseId: z.string().min(1),
              targetSets: z.number().int().min(1).max(20),
              targetReps: z.string().trim().min(1, "Set target reps").max(20),
              targetWeight: z.number().min(0).max(2000).nullable().optional(),
            }),
          )
          .max(30),
      }),
    )
    .min(1, "Add at least one day")
    .max(14),
});
export type RoutineInput = z.infer<typeof routineSchema>;

export const exerciseSchema = z.object({
  name: z.string().trim().min(1, "Name your exercise").max(80),
  primaryMuscle: muscle,
  secondaryMuscles: z.array(muscle).default([]),
  equipment: z.enum(EQUIPMENT),
  instructions: optText(1000),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  weightUnit: z.enum(["kg", "lb"]),
});
export const passwordSchema = z.object({
  current: z.string().min(1, "Enter your current password"),
  next: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(72, "Password must be 72 characters or fewer")
    .refine(utf8ByteLimit(72), "Password must be 72 bytes or fewer"),
});
