import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAnonymousTrainingContext,
  buildOverloadTargets,
  buildReadinessSummary,
  findSmartSwaps,
  parseAndValidateGeneratedPlan,
  type AiExerciseOption,
} from "./coach";
import type { WorkoutRecord } from "@/lib/analytics";

const CATALOG: AiExerciseOption[] = [
  { id: "ex-bench", name: "Barbell Bench Press", primaryMuscle: "Chest", secondaryMuscles: ["Triceps"], equipment: "Barbell" },
  { id: "ex-db-bench", name: "Dumbbell Bench Press", primaryMuscle: "Chest", secondaryMuscles: ["Triceps"], equipment: "Dumbbell" },
  { id: "ex-cable-fly", name: "Cable Fly", primaryMuscle: "Chest", secondaryMuscles: [], equipment: "Cable" },
  { id: "ex-pushup", name: "Push-Up", primaryMuscle: "Chest", secondaryMuscles: ["Triceps"], equipment: "Bodyweight" },
  { id: "ex-squat", name: "Back Squat", primaryMuscle: "Quads", secondaryMuscles: ["Glutes"], equipment: "Barbell" },
];

const mkWorkout = (date: string, weight: number, reps: number, dur = 50): WorkoutRecord => ({
  id: date,
  date: new Date(`${date}T00:00:00Z`),
  muscleGroups: ["Chest"],
  durationMin: dur,
  exercises: [
    { exerciseId: "ex-bench", name: "Barbell Bench Press", primaryMuscle: "Chest", sets: [{ weight, reps }, { weight, reps }] },
  ],
});

test("buildOverloadTargets computes increase and add-reps guidance", () => {
  const same = buildOverloadTargets([mkWorkout("2026-12-10", 80, 8), mkWorkout("2026-12-17", 80, 8)], "kg");
  assert.equal(same[0].action, "increase");
  assert.equal(same[0].nextTarget, "82.5 kg");

  const bumped = buildOverloadTargets([mkWorkout("2026-12-10", 80, 8), mkWorkout("2026-12-17", 82.5, 6)], "kg");
  assert.equal(bumped[0].action, "add-reps");
  assert.equal(bumped[0].nextTarget, "82.5 kg (+1 rep/set)");
});

test("buildReadinessSummary handles normal and high load cleanly", () => {
  const records = [
    mkWorkout("2026-12-05", 80, 8, 50),
    mkWorkout("2026-12-10", 80, 8, 55),
    mkWorkout("2026-12-15", 82.5, 6, 60),
    mkWorkout("2026-12-20", 82.5, 7, 55),
  ];
  const weights = [
    { date: new Date("2026-12-01T00:00:00Z"), weight: 71 },
    { date: new Date("2026-12-20T00:00:00Z"), weight: 70 },
  ];
  const summary = buildReadinessSummary(records, weights, "kg", "2026-12-22");
  assert.equal(summary.recoveryStatus, "Good");
  assert.equal(summary.workoutsLast30d, 4);
  assert.equal(summary.avgDurationMin, 55);
  assert.equal(summary.weightDelta14d, -1);
});

test("findSmartSwaps filters strictly by muscle and equipment constraint", () => {
  assert.deepEqual(
    findSmartSwaps(CATALOG, "ex-bench", "no-barbell").map((s) => s.id),
    ["ex-db-bench", "ex-cable-fly", "ex-pushup"],
  );
  assert.deepEqual(
    findSmartSwaps(CATALOG, "ex-bench", "at-home").map((s) => s.id),
    ["ex-db-bench", "ex-pushup"],
  );
  assert.deepEqual(
    findSmartSwaps(CATALOG, "ex-bench", "joint-friendly").map((s) => s.id),
    ["ex-cable-fly"],
  );
});

test("buildAnonymousTrainingContext contains workout facts and zero PII", () => {
  const { contextText, citations } = buildAnonymousTrainingContext({
    unit: "kg",
    todayIso: "2026-12-24",
    activePlan: {
      name: "PPL",
      type: "PPL",
      days: [{ name: "Push", muscleGroups: ["Chest"], exercises: [{ name: "Barbell Bench Press", targetSets: 3, targetReps: "8-10" }] }],
    },
    records: [mkWorkout("2026-12-20", 82.5, 8, 52)],
    weights: [{ date: new Date("2026-12-20T00:00:00Z"), weight: 69.5 }],
  });
  assert.ok(contextText.includes("Barbell Bench Press"));
  assert.ok(contextText.includes("69.5 kg"));
  assert.ok(!contextText.includes("@"));
  assert.ok(citations.some((c) => c.includes("PPL")));
});

test("parseAndValidateGeneratedPlan accepts valid catalog IDs and strips unknown hallucinated IDs", () => {
  const raw = "```json\n" + JSON.stringify({
    name: "AI Upper",
    type: "CUSTOM",
    days: [
      {
        name: "Upper A",
        muscleGroups: ["Chest"],
        exercises: [
          { exerciseId: "ex-bench", targetSets: 4, targetReps: "6-8", targetWeight: null },
          { exerciseId: "hallucinated-id", targetSets: 3, targetReps: "10", targetWeight: null },
        ],
      },
    ],
  }) + "\n```";
  const result = parseAndValidateGeneratedPlan(raw, CATALOG);
  assert.equal(result.plan.name, "AI Upper");
  assert.equal(result.plan.days[0].exercises.length, 1);
  assert.equal(result.plan.days[0].exercises[0].exerciseId, "ex-bench");
  assert.equal(result.namesById["ex-bench"], "Barbell Bench Press");
});

test("parseAndValidateGeneratedPlan rejects invalid JSON or bad muscle groups", () => {
  assert.throws(() => parseAndValidateGeneratedPlan("not json", CATALOG));
  assert.throws(() =>
    parseAndValidateGeneratedPlan(
      JSON.stringify({ name: "Bad", type: "CUSTOM", days: [{ name: "D1", muscleGroups: ["Wings"], exercises: [] }] }),
      CATALOG,
    ),
  );
});
