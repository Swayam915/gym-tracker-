import {
  currentStreak,
  exerciseSeries,
  formatDurationLabel,
  muscleDistribution,
  personalRecords,
  sessionDurationStats,
  weightChange,
  type WorkoutRecord,
} from "@/lib/analytics";
import { dayStr } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { routineSchema, type RoutineInput } from "@/lib/validation/schemas";

export type AiExerciseOption = {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
};

export type OverloadTarget = {
  exerciseId: string;
  name: string;
  primaryMuscle: string;
  sessionsLogged: number;
  lastDate: string;
  lastMaxWeight: number;
  lastVolume: number;
  lastMaxReps: number;
  action: "increase" | "add-reps" | "maintain";
  badge: string;
  nextTarget: string;
  rationale: string;
};

export type ReadinessSummary = {
  streak: number;
  workoutsLast30d: number;
  avgDurationMin: number | null;
  avgDurationLabel: string;
  timedSessions: number;
  topMuscle: { label: string; value: number } | null;
  lowMuscles: { label: string; value: number }[];
  weightDelta14d: number | null;
  recoveryStatus: "Good" | "Light" | "High Load";
  recoveryDetail: string;
  deloadNote: string;
};

export type SwapConstraint = "no-barbell" | "at-home" | "joint-friendly";

export type SwapSuggestion = {
  id: string;
  name: string;
  primaryMuscle: string;
  equipment: string;
  reason: string;
};

function roundStep(n: number): string {
  return Number(n.toFixed(1)).toString();
}

/** Deterministic progressive-overload recommendations over recent logged sessions ($0 API cost). */
export function buildOverloadTargets(records: WorkoutRecord[], unit: string, limit = 8): OverloadTarget[] {
  const byName = exerciseSeries(records);
  const metaByName = new Map<string, { id: string; primaryMuscle: string }>();
  for (const w of records) {
    for (const e of w.exercises) {
      if (!metaByName.has(e.name)) metaByName.set(e.name, { id: e.exerciseId, primaryMuscle: e.primaryMuscle });
    }
  }

  return Object.entries(byName)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, limit)
    .map(([name, pts]) => {
      const meta = metaByName.get(name) ?? { id: name, primaryMuscle: "Other" };
      const last = pts[pts.length - 1];
      const prev = pts.length >= 2 ? pts[pts.length - 2] : null;
      const step = unit === "lb" ? 5 : 2.5;

      if (last.maxWeight === 0) {
        return {
          exerciseId: meta.id,
          name,
          primaryMuscle: meta.primaryMuscle,
          sessionsLogged: pts.length,
          lastDate: last.date,
          lastMaxWeight: 0,
          lastVolume: Math.round(last.volume),
          lastMaxReps: last.maxReps,
          action: "add-reps" as const,
          badge: "Add +1 rep",
          nextTarget: `${last.maxReps + 1} reps`,
          rationale: `Bodyweight movement logged ${pts.length} time${pts.length === 1 ? "" : "s"}. Aim to beat ${last.maxReps} reps cleanly.`,
        };
      }

      if (prev && last.maxWeight > prev.maxWeight) {
        return {
          exerciseId: meta.id,
          name,
          primaryMuscle: meta.primaryMuscle,
          sessionsLogged: pts.length,
          lastDate: last.date,
          lastMaxWeight: last.maxWeight,
          lastVolume: Math.round(last.volume),
          lastMaxReps: last.maxReps,
          action: "add-reps" as const,
          badge: "Hold & add reps",
          nextTarget: `${roundStep(last.maxWeight)} ${unit} (+1 rep/set)`,
          rationale: `Weight increased from ${roundStep(prev.maxWeight)} to ${roundStep(last.maxWeight)} ${unit}. Consolidate reps before bumping load again.`,
        };
      }

      if (prev && last.volume < prev.volume * 0.9) {
        return {
          exerciseId: meta.id,
          name,
          primaryMuscle: meta.primaryMuscle,
          sessionsLogged: pts.length,
          lastDate: last.date,
          lastMaxWeight: last.maxWeight,
          lastVolume: Math.round(last.volume),
          lastMaxReps: last.maxReps,
          action: "maintain" as const,
          badge: "Match & recover",
          nextTarget: `${roundStep(last.maxWeight)} ${unit} (match volume)`,
          rationale: `Recent volume dipped vs the prior session (${Math.round(last.volume)} vs ${Math.round(prev.volume)}). Match it with crisp form before adding load.`,
        };
      }

      return {
        exerciseId: meta.id,
        name,
        primaryMuscle: meta.primaryMuscle,
        sessionsLogged: pts.length,
        lastDate: last.date,
        lastMaxWeight: last.maxWeight,
        lastVolume: Math.round(last.volume),
        lastMaxReps: last.maxReps,
        action: "increase" as const,
        badge: `Increase +${step} ${unit}`,
        nextTarget: `${roundStep(last.maxWeight + step)} ${unit}`,
        rationale: prev
          ? `Consistent output across recent sessions. Ready to test +${step} ${unit} on your top set.`
          : `Baseline logged at ${roundStep(last.maxWeight)} ${unit}. Progress by +${step} ${unit} once target reps feel solid.`,
      };
    });
}

/** Deterministic readiness, duration zone, and muscle balance summary ($0 API cost). */
export function buildReadinessSummary(
  records: WorkoutRecord[],
  weights: { date: Date; weight: number }[],
  unit: string,
  todayIso: string,
): ReadinessSummary {
  const cutoffMs = new Date(`${todayIso}T00:00:00Z`).getTime() - 29 * 86_400_000;
  const last30 = records.filter((w) => w.date.getTime() >= cutoffMs);
  const muscles = muscleDistribution(last30);
  const durStats = sessionDurationStats(last30.map((w) => w.durationMin));
  const streak = currentStreak(records.map((w) => dayStr(w.date)), todayIso);
  const weightDelta14d = weightChange(weights, 14);

  const topMuscle = muscles[0] ?? null;
  const lowMuscles = muscles.length >= 3 ? muscles.slice(-2) : [];

  let recoveryStatus: ReadinessSummary["recoveryStatus"] = "Good";
  let recoveryDetail = "Training volume and session length sit inside a sustainable zone.";
  let deloadNote = "No fatigue spike detected. Continue progressive overload and schedule a light week only if performance dips twice in a row.";

  if (last30.length < 4) {
    recoveryStatus = "Light";
    recoveryDetail = `Only ${last30.length} workout${last30.length === 1 ? "" : "s"} logged in the last 30 days. Focus on consistency first.`;
    deloadNote = "No deload needed while ramping up your routine.";
  } else if ((durStats.avgMinutes ?? 0) > 85 || last30.length >= 22) {
    recoveryStatus = "High Load";
    recoveryDetail = durStats.avgMinutes
      ? `High recent workload (${last30.length} sessions / 30d, avg ${formatDurationLabel(durStats.avgMinutes)}). Watch sleep and joint soreness.`
      : `High recent frequency (${last30.length} sessions / 30d). Prioritize recovery days.`;
    deloadNote = "Consider a 5–7 day deload (keep weights moderate, cut sets ~35%) if lifts stall or fatigue builds.";
  } else if (durStats.avgMinutes != null) {
    recoveryDetail = `Avg session is ${formatDurationLabel(durStats.avgMinutes)} across ${last30.length} workouts in the last 30 days.`;
  }

  void unit;
  return {
    streak,
    workoutsLast30d: last30.length,
    avgDurationMin: durStats.avgMinutes,
    avgDurationLabel: durStats.avgMinutes != null ? formatDurationLabel(durStats.avgMinutes) : "Not logged yet",
    timedSessions: durStats.timedSessions,
    topMuscle,
    lowMuscles,
    weightDelta14d,
    recoveryStatus,
    recoveryDetail,
    deloadNote,
  };
}

/** Deterministic substitute finder inside the user's actual Exercise library ($0 API cost). */
export function findSmartSwaps(
  exercises: AiExerciseOption[],
  sourceId: string,
  constraint: SwapConstraint,
  limit = 6,
): SwapSuggestion[] {
  const src = exercises.find((e) => e.id === sourceId);
  if (!src) return [];

  const allow = (e: AiExerciseOption) => {
    if (constraint === "no-barbell") return e.equipment !== "Barbell";
    if (constraint === "at-home") return ["Bodyweight", "Dumbbell", "Band", "Kettlebell", "Other"].includes(e.equipment);
    return ["Machine", "Cable", "Band"].includes(e.equipment);
  };

  const label =
    constraint === "no-barbell" ? "avoids barbell setup" :
    constraint === "at-home" ? "fits home/minimal equipment" :
    "offers guided, joint-friendly resistance";

  return exercises
    .filter((e) => e.id !== src.id && e.primaryMuscle === src.primaryMuscle && allow(e))
    .slice(0, limit)
    .map((e) => ({
      id: e.id,
      name: e.name,
      primaryMuscle: e.primaryMuscle,
      equipment: e.equipment,
      reason: `Targets ${src.primaryMuscle} (${e.equipment}) and ${label}.`,
    }));
}

/**
 * Builds an anonymized, PII-free summary for Gemini RAG prompts.
 * Never includes user.name, user.email, or database userId.
 */
export function buildAnonymousTrainingContext(params: {
  unit: string;
  todayIso: string;
  activePlan: { name: string; type: string; days: { name: string; muscleGroups: string[]; exercises: { name: string; targetSets: number; targetReps: string }[] }[] } | null;
  records: WorkoutRecord[];
  weights: { date: Date; weight: number }[];
}): { contextText: string; citations: string[] } {
  const { unit, todayIso, activePlan, records, weights } = params;
  const recent = [...records].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 12);
  const muscles30 = muscleDistribution(records.filter((w) => w.date.getTime() >= new Date(`${todayIso}T00:00:00Z`).getTime() - 29 * 86_400_000));
  const durStats = sessionDurationStats(records.map((w) => w.durationMin));
  const prs = personalRecords(records).slice(0, 12);
  const sortedWeights = [...weights].sort((a, b) => a.date.getTime() - b.date.getTime());
  const latestW = sortedWeights[sortedWeights.length - 1];
  const delta14 = weightChange(sortedWeights, 14);
  const streak = currentStreak(records.map((w) => dayStr(w.date)), todayIso);

  const lines: string[] = [
    `Date: ${todayIso}`,
    `Weight unit: ${unit}`,
    `Current streak: ${streak} day(s)`,
    `Total workouts in context: ${records.length}`,
    `Avg session duration: ${durStats.avgMinutes != null ? formatDurationLabel(durStats.avgMinutes) : "n/a"} (${durStats.timedSessions} timed)`,
  ];

  if (latestW) {
    lines.push(`Latest body weight: ${latestW.weight} ${unit} (${dayStr(latestW.date)})${delta14 != null ? `, 14d change: ${delta14 > 0 ? "+" : ""}${delta14} ${unit}` : ""}`);
  } else {
    lines.push("Latest body weight: none logged");
  }

  if (activePlan) {
    lines.push(`Active routine: ${activePlan.name} (${activePlan.type})`);
    for (const d of activePlan.days) {
      lines.push(`  - Day "${d.name}" [${d.muscleGroups.join(", ")}]: ${d.exercises.map((e) => `${e.name} ${e.targetSets}x${e.targetReps}`).join(", ")}`);
    }
  } else {
    lines.push("Active routine: none");
  }

  if (muscles30.length) {
    lines.push(`Last 30d sets by muscle: ${muscles30.map((m) => `${m.label}: ${m.value}`).join(", ")}`);
  }

  if (prs.length) {
    lines.push(`Top PRs: ${prs.map((p) => `${p.name} max ${p.maxWeight}${unit} (${p.bestSet}, ${p.weightDate}) / max reps ${p.maxReps}`).join("; ")}`);
  }

  if (recent.length) {
    lines.push("Recent workouts:");
    for (const w of recent) {
      const exStr = w.exercises
        .map((e) => `${e.name} [${e.sets.map((s) => `${s.weight}x${s.reps}`).join(", ")}]`)
        .join(" | ");
      lines.push(`  - ${dayStr(w.date)}${w.durationMin ? ` (${w.durationMin}m)` : ""}: ${exStr}`);
    }
  } else {
    lines.push("Recent workouts: none logged yet");
  }

  const citations: string[] = [];
  if (activePlan) citations.push(`Plan: ${activePlan.name}`);
  citations.push(`${records.length} logged workout${records.length === 1 ? "" : "s"}`);
  if (latestW) citations.push(`${sortedWeights.length} weigh-in${sortedWeights.length === 1 ? "" : "s"}`);
  if (prs.length) citations.push(`${prs.length} PR record${prs.length === 1 ? "" : "s"}`);

  return { contextText: lines.join("\n"), citations };
}

/** Validates Gemini JSON output strictly against routineSchema and real accessible exercise IDs. */
export function parseAndValidateGeneratedPlan(
  rawText: string,
  allowedExercises: AiExerciseOption[],
): { plan: RoutineInput; namesById: Record<string, string> } {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AppError("Gemini returned invalid plan JSON. Please try generating again.", "CONFLICT");
  }

  const allowedMap = new Map(allowedExercises.map((e) => [e.id, e]));
  const nameToEx = new Map(allowedExercises.map((e) => [e.name.toLowerCase(), e]));

  // Normalize exercise references if the model returned a valid name or trim whitespace, still rejecting unknown exercises.
  if (parsedJson && typeof parsedJson === "object" && Array.isArray((parsedJson as { days?: unknown[] }).days)) {
    const obj = parsedJson as { name?: unknown; type?: unknown; days: Array<{ name?: unknown; muscleGroups?: unknown; exercises?: unknown[] }> };
    obj.type = "CUSTOM";
    for (const d of obj.days) {
      if (!Array.isArray(d.exercises)) continue;
      const validEx: unknown[] = [];
      for (const rawEx of d.exercises) {
        if (!rawEx || typeof rawEx !== "object") continue;
        const ex = rawEx as { exerciseId?: unknown; targetSets?: unknown; targetReps?: unknown; targetWeight?: unknown };
        const idStr = typeof ex.exerciseId === "string" ? ex.exerciseId.trim() : "";
        const resolved = allowedMap.get(idStr) ?? nameToEx.get(idStr.toLowerCase());
        if (!resolved) continue;
        validEx.push({
          exerciseId: resolved.id,
          targetSets: Math.min(20, Math.max(1, Math.round(Number(ex.targetSets) || 3))),
          targetReps: typeof ex.targetReps === "string" && ex.targetReps.trim() ? ex.targetReps.trim().slice(0, 20) : "8-12",
          targetWeight: null,
        });
      }
      d.exercises = validEx;
    }
  }

  const validated = routineSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError("Generated plan did not pass validation. Please try again.", "CONFLICT");
  }

  for (const day of validated.data.days) {
    for (const ex of day.exercises) {
      if (!allowedMap.has(ex.exerciseId)) {
        throw new AppError("Generated plan referenced an unavailable exercise.", "FORBIDDEN");
      }
    }
  }

  const namesById: Record<string, string> = {};
  for (const day of validated.data.days) {
    for (const ex of day.exercises) {
      const match = allowedMap.get(ex.exerciseId);
      if (match) namesById[ex.exerciseId] = match.name;
    }
  }

  return { plan: validated.data, namesById };
}
