import { z } from "zod";
import { EQUIPMENT, MUSCLE_GROUPS, ROUTINE_TYPES } from "@/lib/constants";

export function isValidIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (y < 1900 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const day = z.string().refine(isValidIsoDate, "Choose a valid date");
const muscle = z.enum(MUSCLE_GROUPS);
const optText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).optional().default("");

const utf8ByteLimit = (maxBytes: number) => (val: string) => new TextEncoder().encode(val).length <= maxBytes;

export const idSchema = z.string().trim().min(1, "Missing item id").max(128, "Invalid item id");
const refIdSchema = z.string().trim().min(1).max(128);

export function formText(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

export function formTextList(fd: FormData, key: string): string[] {
  return fd.getAll(key).filter((v): v is string => typeof v === "string");
}

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.string().trim().toLowerCase().max(254, "Email address is too long").email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be 72 characters or fewer")
    .refine(utf8ByteLimit(72), "Password must be 72 bytes or fewer"),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254, "Email address is too long").email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(256, "Password is too long"),
}).strict();

const setSchema = z.object({
  weight: z.number({ error: "Enter a weight for every set" }).min(0).max(2000),
  reps: z.number({ error: "Enter reps for every set" }).int().min(0).max(1000),
}).strict();

export const workoutSchema = z.object({
  date: day,
  name: optText(80),
  muscleGroups: z.array(muscle).max(MUSCLE_GROUPS.length),
  durationMin: z.number().int().min(1).max(120, "Workout duration cannot exceed 120 minutes (2 hrs)").nullable().optional(),
  notes: optText(2000),
  sourceDayId: z.union([refIdSchema, z.literal("").transform(() => null)]).nullable().optional(),
  exercises: z
    .array(
      z.object({
        exerciseId: refIdSchema,
        sets: z.array(setSchema).min(1, "Each exercise needs at least one set").max(50),
      }).strict(),
    )
    .min(1, "Add at least one exercise")
    .max(40),
}).strict();
export type WorkoutInput = z.infer<typeof workoutSchema>;

export const weightSchema = z.object({
  date: day,
  weight: z.preprocess(
    (v) => {
      if (typeof v === "number") return v;
      if (typeof v === "string") {
        const t = v.trim();
        return t === "" ? NaN : Number(t);
      }
      return NaN;
    },
    z.number({ error: "Enter your weight" }).finite("Enter your weight").positive("Enter your weight").max(1000),
  ),
  note: optText(300),
}).strict();

export const routineSchema = z.object({
  name: z.string().trim().min(1, "Name your routine").max(60),
  type: z.enum(ROUTINE_TYPES),
  days: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Every day needs a name").max(60),
        muscleGroups: z.array(muscle).max(MUSCLE_GROUPS.length),
        exercises: z
          .array(
            z.object({
              exerciseId: refIdSchema,
              targetSets: z.number().int().min(1).max(20),
              targetReps: z.string().trim().min(1, "Set target reps").max(20),
              targetWeight: z.number().min(0).max(2000).nullable().optional(),
            }).strict(),
          )
          .max(30),
      }).strict(),
    )
    .min(1, "Add at least one day")
    .max(14),
}).strict();
export type RoutineInput = z.infer<typeof routineSchema>;

export const exerciseSchema = z.object({
  name: z.string().trim().min(1, "Name your exercise").max(80),
  primaryMuscle: muscle,
  secondaryMuscles: z.array(muscle).max(MUSCLE_GROUPS.length).default([]),
  equipment: z.enum(EQUIPMENT),
  instructions: optText(1000),
}).strict();

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  weightUnit: z.enum(["kg", "lb"]),
}).strict();

export const passwordSchema = z.object({
  current: z.string().min(1, "Enter your current password").max(256, "Password is too long"),
  next: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(72, "Password must be 72 characters or fewer")
    .refine(utf8ByteLimit(72), "Password must be 72 bytes or fewer"),
}).strict();
