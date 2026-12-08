import test from "node:test";
import assert from "node:assert/strict";
import { signToken, verifyToken } from "../../lib/auth/token";
import { checkRateLimit, resetRateLimitStore } from "../../lib/auth/rate-limit";
import { AppError } from "../../lib/errors";
import { idSchema, passwordSchema, signupSchema, weightSchema, workoutSchema } from "../../lib/validation/schemas";
import { UserService } from "../services/user.service";
import { WorkoutService } from "../services/workout.service";
import type { IUserRepository, SafeUser } from "../repositories/user.repository";
import type { IWorkoutRepository, WorkoutWithDetails } from "../repositories/workout.repository";

process.env.AUTH_SECRET = "test-secret-key-with-more-than-32-characters-12345";

test("JWT signToken and verifyToken preserve userId and tokenVersion, reject tampering", async () => {
  const token = await signToken("usr_123", 3);
  const verified = await verifyToken(token);
  assert.deepEqual(verified, { userId: "usr_123", tokenVersion: 3 });

  const tampered = token.slice(0, -4) + "abcd";
  assert.equal(await verifyToken(tampered), null);
});

test("checkRateLimit enforces max attempts within window and resets after window", () => {
  resetRateLimitStore();
  const t0 = 1_000_000;
  checkRateLimit("login:1.2.3.4:a@b.com", 2, 60_000, t0);
  checkRateLimit("login:1.2.3.4:a@b.com", 2, 60_000, t0 + 100);
  assert.throws(
    () => checkRateLimit("login:1.2.3.4:a@b.com", 2, 60_000, t0 + 200),
    (err: unknown) => err instanceof AppError && err.code === "UNAUTHORIZED",
  );
  // After window expires, requests succeed again
  checkRateLimit("login:1.2.3.4:a@b.com", 2, 60_000, t0 + 60_001);
});

test("UserService.signup surfaces CONFLICT on duplicate email and increments tokenVersion on password change", async () => {
  const usersMap = new Map<string, SafeUser & { passwordHash: string | null; googleId?: string; tokenVersion: number }>();
  const repo: IUserRepository = {
    async findById(id) {
      return [...usersMap.values()].find((u) => u.id === id) ?? null;
    },
    async findAuthByEmail(email) {
      return usersMap.get(email) ?? null;
    },
    async findHash(id) {
      return [...usersMap.values()].find((u) => u.id === id)?.passwordHash ?? null;
    },
    async create(d) {
      if (usersMap.has(d.email)) throw new AppError("An account with this email already exists", "CONFLICT");
      const user = { id: "u1", email: d.email, name: d.name, weightUnit: "kg", passwordHash: d.passwordHash, tokenVersion: 0 };
      usersMap.set(d.email, user);
      return user;
    },
    async upsertGoogleUser(d) {
      const byG = [...usersMap.values()].find((u) => u.googleId === d.googleId);
      if (byG) return { user: byG, isNew: false };
      const byE = usersMap.get(d.email);
      if (byE) {
        byE.googleId = d.googleId;
        return { user: byE, isNew: false };
      }
      const user = { id: `g_${usersMap.size + 1}`, email: d.email, name: d.name, weightUnit: "kg", passwordHash: null, googleId: d.googleId, tokenVersion: 0 };
      usersMap.set(d.email, user);
      return { user, isNew: true };
    },
    async update(id, d) {
      const u = [...usersMap.values()].find((x) => x.id === id)!;
      Object.assign(u, d);
      return u;
    },
    async setPassword(id, hash) {
      const u = [...usersMap.values()].find((x) => x.id === id)!;
      u.passwordHash = hash;
      u.tokenVersion += 1;
    },
  };

  let starterCalls = 0;
  const service = new UserService(repo, async () => { starterCalls += 1; });
  const created = await service.signup({ name: "Alex", email: "alex@example.com", password: "password123" });
  assert.equal(created.tokenVersion, 0);
  assert.equal(starterCalls, 1);

  await assert.rejects(
    () => service.signup({ name: "Alex2", email: "alex@example.com", password: "password123" }),
    (err: unknown) => err instanceof AppError && err.code === "CONFLICT",
  );

  // Google-only user triggers starter routines once and blocks password login cleanly
  const g1 = await service.loginWithGoogle({ googleId: "sub_999", email: "google@example.com", name: "Sam" });
  assert.equal(g1.isNew, true);
  assert.equal(starterCalls, 2);

  const g2 = await service.loginWithGoogle({ googleId: "sub_999", email: "google@example.com", name: "Sam" });
  assert.equal(g2.isNew, false);
  assert.equal(starterCalls, 2);

  await assert.rejects(
    () => service.login({ email: "google@example.com", password: "anypassword" }),
    (err: unknown) => err instanceof AppError && err.code === "UNAUTHORIZED",
  );

  await service.changePassword(created.id, { current: "password123", next: "newpassword123" });
  const updated = await repo.findById(created.id);
  assert.equal(updated?.tokenVersion, 1);
});

test("WorkoutService enforces userId scoping (IDOR returns NOT_FOUND)", async () => {
  const owned = new Map<string, WorkoutWithDetails>([
    ["w1", { id: "w1", userId: "userA", date: new Date(), name: "Push", muscleGroups: "Chest", durationMin: 45, notes: null, sourceDayId: null, createdAt: new Date(), updatedAt: new Date(), exercises: [] }],
  ]);

  const workoutRepo: IWorkoutRepository = {
    async list() { return []; },
    async count() { return 0; },
    async listAll() { return []; },
    async listAnalytics() { return []; },
    async listDates() { return []; },
    async listPersonalRecords() { return []; },
    async dayOwned(userId, dayId) { return userId === "userA" && dayId === "dayA"; },
    async get(userId, id) {
      const w = owned.get(id);
      return w && w.userId === userId ? w : null;
    },
    async create() { throw new Error("unused"); },
    async update(userId, id) {
      const w = owned.get(id);
      return w && w.userId === userId ? w : null;
    },
    async delete(userId, id) {
      const w = owned.get(id);
      return Boolean(w && w.userId === userId);
    },
  };

  const svc = new WorkoutService(workoutRepo, { async accessibleIds(_u, ids) { return new Set(ids); } });
  assert.equal(await svc.get("userB", "w1"), null);
  await assert.rejects(
    () => svc.delete("userB", "w1"),
    (err: unknown) => err instanceof AppError && err.code === "NOT_FOUND",
  );
  await assert.rejects(
    () => svc.update("userB", "w1", {
      date: "2026-12-01",
      name: "Hijack",
      muscleGroups: ["Chest"],
      exercises: [{ exerciseId: "ex1", sets: [{ weight: 50, reps: 10 }] }],
    }),
    (err: unknown) => err instanceof AppError && err.code === "NOT_FOUND",
  );
});

test("WorkoutService rejects foreign sourceDayId with FORBIDDEN", async () => {
  const workoutRepo: IWorkoutRepository = {
    async list() { return []; },
    async count() { return 0; },
    async listAll() { return []; },
    async listAnalytics() { return []; },
    async listDates() { return []; },
    async listPersonalRecords() { return []; },
    async dayOwned(userId, dayId) { return userId === "userA" && dayId === "dayA"; },
    async get() { return null; },
    async create() { throw new Error("unused"); },
    async update() { return null; },
    async delete() { return false; },
  };
  const svc = new WorkoutService(workoutRepo, { async accessibleIds(_u, ids) { return new Set(ids); } });
  await assert.rejects(
    () => svc.create("userB", {
      date: "2026-12-01",
      name: "Push",
      muscleGroups: ["Chest"],
      sourceDayId: "dayA",
      exercises: [{ exerciseId: "ex1", sets: [{ weight: 50, reps: 10 }] }],
    }),
    (err: unknown) => err instanceof AppError && err.code === "FORBIDDEN",
  );
});

test("Validation schemas reject invalid inputs and enforce 72-byte password cap", () => {
  assert.equal(signupSchema.safeParse({ name: "A", email: "bad-email", password: "123" }).success, false);
  assert.equal(signupSchema.safeParse({ name: "A", email: "a@b.com", password: "a".repeat(73) }).success, false);
  assert.equal(passwordSchema.safeParse({ current: "oldpass12", next: "🔒".repeat(19) }).success, false); // 76 UTF-8 bytes
  assert.equal(idSchema.safeParse(null).success, false);
  assert.equal(idSchema.safeParse("   ").success, false);
  assert.equal(weightSchema.safeParse({ date: "2026-12-01", weight: -5 }).success, false);
  assert.equal(workoutSchema.safeParse({ date: "not-a-date", muscleGroups: [], exercises: [] }).success, false);
});
