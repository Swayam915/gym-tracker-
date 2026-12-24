import test from "node:test";
import assert from "node:assert/strict";
import { DURATION_RANGES, currentStreak, weightChange, resolveRange, bucketWorkouts, sessionDurationStats, formatDurationLabel, type WorkoutRecord } from "./index";

test("streak allows one rest day, breaks after two", () => {
  assert.equal(currentStreak(["2026-11-08", "2026-11-06", "2026-11-05"], "2026-11-08"), 3);
  assert.equal(currentStreak(["2026-11-05"], "2026-11-08"), 0);
  assert.equal(currentStreak([], "2026-11-08"), 0);
});

test("weight change compares against last entry on/before the cutoff", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  const e = [{ date: d("2026-10-01"), weight: 82 }, { date: d("2026-11-01"), weight: 80.5 }, { date: d("2026-11-08"), weight: 80 }];
  assert.equal(weightChange(e, 7), -0.5);
  assert.equal(weightChange(e, 30), -2);
  assert.equal(weightChange(e.slice(0, 1), 7), null);
});

test("range resolution falls back to a month", () => {
  const r = resolveRange("bogus", undefined, undefined, new Date("2026-11-08T10:00:00Z"));
  assert.equal(r.key, "month");
  assert.equal(r.to.toISOString().slice(0, 10), "2026-11-08");
});

test("bucketing sums volume per week", () => {
  const w = (date: string): WorkoutRecord => ({ id: date, date: new Date(`${date}T00:00:00Z`), muscleGroups: [], durationMin: null,
    exercises: [{ exerciseId: "a", name: "A", primaryMuscle: "Chest", sets: [{ weight: 100, reps: 5 }] }] });
  const b = bucketWorkouts([w("2026-11-02"), w("2026-11-04"), w("2026-11-09")], "week");
  assert.deepEqual(b.map((x) => [x.workouts, x.volume]), [[2, 1000], [1, 500]]);
});

test("sessionDurationStats computes 2-hour buckets and highlights average zone", () => {
  const stats = sessionDurationStats([25, 35, 50, 65, 80, 105, null, 180]);
  assert.equal(stats.timedSessions, 6);
  assert.equal(stats.avgMinutes, 60);
  assert.equal(formatDurationLabel(60), "1 hr");
  assert.equal(formatDurationLabel(75), "1hr 15m");
  assert.deepEqual(
    stats.buckets.map((b) => [b.key, b.sessions, b.isAvgBucket]),
    [
      ["lt30", 1, false],
      ["30-45", 1, false],
      ["45-60", 1, false],
      ["60-75", 1, true],
      ["75-90", 1, false],
      ["90-120", 1, false],
    ],
  );

  const midpointStats = sessionDurationStats(DURATION_RANGES.map((r) => r.midpointMin));
  assert.deepEqual(
    midpointStats.buckets.map((b) => b.sessions),
    [1, 1, 1, 1, 1, 1],
  );
});
