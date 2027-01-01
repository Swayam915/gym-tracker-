"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { buildAnonymousTrainingContext, buildReadinessSummary, parseAndValidateGeneratedPlan, type SwapConstraint } from "@/lib/ai/coach";
import { generateWithGemini, type GeminiContent } from "@/lib/ai/gemini";
import { splitCsv, MUSCLE_GROUPS } from "@/lib/constants";
import { addDays, todayStr, toDay } from "@/lib/dates";
import { AppError, run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { idSchema, routineSchema } from "@/lib/validation/schemas";
import type { WorkoutRecord } from "@/lib/analytics";
import { db } from "@/server/db";
import { exercises, routines } from "@/server/container";
import { PrismaWorkoutRepository } from "@/server/repositories/workout.repository";
import { PrismaWeightRepository } from "@/server/repositories/weight.repository";

const workoutRepo = new PrismaWorkoutRepository(db);
const weightRepo = new PrismaWeightRepository(db);

const AI_LIMIT_PER_HOUR = 15;
const HOUR_MS = 3_600_000;

const askSchema = z.object({
  question: z.string().trim().min(2, "Ask a short fitness or workout question.").max(500, "Keep questions under 500 characters."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string().trim().min(1).max(800),
      }).strict(),
    )
    .max(8)
    .optional()
    .default([]),
}).strict();

const planPromptSchema = z.object({
  goal: z.enum(["Hypertrophy", "Strength", "Fat Loss", "General Fitness"]),
  daysPerWeek: z.number().int().min(3).max(6),
  equipment: z.enum(["Full Gym", "Dumbbells Only", "Home / Bodyweight"]),
  sessionLength: z.enum(["30-45", "45-60", "60-75"]),
}).strict();

const swapCueSchema = z.object({
  sourceId: idSchema,
  swapId: idSchema,
  constraint: z.enum(["no-barbell", "at-home", "joint-friendly"]),
}).strict();

async function loadUserContext(userId: string) {
  const todayIso = todayStr();
  const today = toDay(todayIso);
  const [rawWorkouts, rawWeights, activePlan] = await Promise.all([
    workoutRepo.listAnalytics(userId, { from: addDays(today, -179) }),
    weightRepo.listRecent(userId, 60),
    routines.active(userId),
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

  const normalizedPlan = activePlan
    ? {
        name: activePlan.name,
        type: activePlan.type,
        days: activePlan.days.map((d) => ({
          name: d.name,
          muscleGroups: splitCsv(d.muscleGroups),
          exercises: d.exercises.map((e) => ({
            name: e.exercise.name,
            targetSets: e.targetSets,
            targetReps: e.targetReps,
          })),
        })),
      }
    : null;

  return { todayIso, records, weights: rawWeights, activePlan: normalizedPlan };
}

export async function askAiCoach(raw: unknown) {
  const user = await requireUser();
  return run(async () => {
    checkRateLimit(`ai:${user.id}`, AI_LIMIT_PER_HOUR, HOUR_MS);
    const input = askSchema.parse(raw);
    const ctx = await loadUserContext(user.id);
    const { contextText, citations } = buildAnonymousTrainingContext({
      unit: user.weightUnit,
      todayIso: ctx.todayIso,
      activePlan: ctx.activePlan,
      records: ctx.records,
      weights: ctx.weights,
    });

    const contents: GeminiContent[] = [
      ...input.history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      { role: "user", parts: [{ text: input.question }] },
    ];

    const reply = await generateWithGemini({
      systemInstruction: [
        "You are Ironlog AI Coach, a concise, evidence-based strength and hypertrophy assistant.",
        "Use ONLY the anonymized training data provided below to answer. Do not invent logged numbers that are not present.",
        "Keep answers practical, encouraging, under 140 words, and avoid medical diagnoses. For pain/injury questions, advise seeing a qualified professional.",
        "",
        "ANONYMIZED TRAINING CONTEXT:",
        contextText,
      ].join("\n"),
      contents,
      maxOutputTokens: 380,
      temperature: 0.35,
    });

    return { reply, citations };
  });
}

export async function generateWeeklyRecap() {
  const user = await requireUser();
  return run(async () => {
    checkRateLimit(`ai:${user.id}`, AI_LIMIT_PER_HOUR, HOUR_MS);
    const ctx = await loadUserContext(user.id);
    const summary = buildReadinessSummary(ctx.records, ctx.weights, user.weightUnit, ctx.todayIso);

    const recap = await generateWithGemini({
      systemInstruction: [
        "Write a crisp 3-to-4 sentence weekly fitness recap based strictly on the anonymized stats below.",
        "Highlight one strength/win, one balance or recovery watch-out, and one actionable focus for next week. No fluff.",
      ].join("\n"),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: JSON.stringify({
                unit: user.weightUnit,
                ...summary,
              }),
            },
          ],
        },
      ],
      maxOutputTokens: 240,
      temperature: 0.4,
    });

    return { recap };
  });
}

export async function generateAiPlan(raw: unknown) {
  const user = await requireUser();
  return run(async () => {
    checkRateLimit(`ai:${user.id}`, AI_LIMIT_PER_HOUR, HOUR_MS);
    const input = planPromptSchema.parse(raw);
    const lib = await exercises.list(user.id);

    const allowedEq =
      input.equipment === "Home / Bodyweight"
        ? new Set(["Bodyweight", "Band", "Other"])
        : input.equipment === "Dumbbells Only"
          ? new Set(["Dumbbell", "Bodyweight", "Band", "Other"])
          : null;

    const filtered = allowedEq ? lib.filter((e) => allowedEq.has(e.equipment)) : lib;
    const pool = filtered.length >= 8 ? filtered : lib;
    const compactCatalog = pool.slice(0, 60).map((e) => ({
      id: e.id,
      name: e.name,
      muscle: e.primaryMuscle,
      equipment: e.equipment,
    }));

    const exCount = input.sessionLength === "30-45" ? "3 to 4" : input.sessionLength === "45-60" ? "4 to 5" : "5 to 6";

    const rawJson = await generateWithGemini({
      systemInstruction: [
        "You are a strength coach generating a structured workout routine JSON for Ironlog.",
        "Use ONLY exerciseId values from the provided EXERCISE CATALOG. Never invent IDs.",
        `muscleGroups values must come strictly from: ${MUSCLE_GROUPS.join(", ")}.`,
        "Return strict JSON matching this shape: { name: string, type: \"CUSTOM\", days: [{ name: string, muscleGroups: string[], exercises: [{ exerciseId: string, targetSets: number, targetReps: string, targetWeight: null }] }] }.",
      ].join("\n"),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: JSON.stringify({
                goal: input.goal,
                daysPerWeek: input.daysPerWeek,
                equipment: input.equipment,
                sessionLengthMins: input.sessionLength,
                exercisesPerDay: exCount,
                catalog: compactCatalog,
              }),
            },
          ],
        },
      ],
      jsonMode: true,
      maxOutputTokens: 2400,
      temperature: 0.35,
    });

    const allowedOptions = lib.map((e) => ({
      id: e.id,
      name: e.name,
      primaryMuscle: e.primaryMuscle,
      secondaryMuscles: e.secondaryMuscles,
      equipment: e.equipment,
    }));

    return parseAndValidateGeneratedPlan(rawJson, allowedOptions);
  });
}

export async function saveGeneratedRoutine(raw: unknown) {
  const user = await requireUser();
  const res = await run(async () => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    const validated = routineSchema.parse(raw);
    const created = await routines.create(user.id, validated);
    await routines.activate(user.id, created.id);
    return created.id;
  }, "AI plan saved and activated");

  if (res.ok) {
    revalidatePath("/routines");
    revalidatePath("/workouts/new");
    revalidatePath("/dashboard");
    revalidatePath("/calendar");
    revalidatePath("/ai-coach");
  }
  return res;
}

export async function explainExerciseSwap(raw: unknown) {
  const user = await requireUser();
  return run(async () => {
    checkRateLimit(`ai:${user.id}`, AI_LIMIT_PER_HOUR, HOUR_MS);
    const input = swapCueSchema.parse(raw);
    const lib = await exercises.list(user.id);
    const src = lib.find((e) => e.id === input.sourceId);
    const swap = lib.find((e) => e.id === input.swapId);
    if (!src || !swap) throw new AppError("Selected exercise was not found in your library.", "NOT_FOUND");

    const constraintLabel: Record<SwapConstraint, string> = {
      "no-barbell": "no barbell available",
      "at-home": "training at home with minimal equipment",
      "joint-friendly": "looking for joint-friendly guided resistance",
    };

    const cue = await generateWithGemini({
      systemInstruction: "You are a concise strength coach. Reply in exactly 2 short practical sentences explaining how the swap keeps similar muscle stimulus and one form tip.",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Swapping ${src.name} (${src.primaryMuscle}, ${src.equipment}) to ${swap.name} (${swap.primaryMuscle}, ${swap.equipment}) because: ${constraintLabel[input.constraint]}.`,
            },
          ],
        },
      ],
      maxOutputTokens: 160,
      temperature: 0.35,
    });

    return { cue };
  });
}
