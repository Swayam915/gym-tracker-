import test from "node:test";
import assert from "node:assert/strict";
import { currentStreak, weightChange, resolveRange, bucketWorkouts, type WorkoutRecord } from "./index";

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
