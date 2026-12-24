import test from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { signToken, verifyToken } from "../../lib/auth/token";
import { shouldUseSecureCookie } from "../../lib/auth/cookie";
import { resolveOAuthOrigin } from "../../lib/auth/oauth";
import { sanitizeFlashMessage, sanitizeLoginError } from "../../lib/messages";
import { resolveRange } from "../../lib/analytics";
import { uid } from "../../lib/uid";
import { checkRateLimit, getClientIp, resetRateLimitStore } from "../../lib/auth/rate-limit";
import { AppError } from "../../lib/errors";
import {
  exerciseSchema,
  formText,
  formTextList,
  idSchema,
  loginSchema,
  passwordSchema,
  profileSchema,
  routineSchema,
  signupSchema,
  weightSchema,
  workoutSchema,
} from "../../lib/validation/schemas";
import { AnalyticsService } from "../services/analytics.service";
import { ExerciseService } from "../services/exercise.service";
import { RoutineService } from "../services/routine.service";
import { UserService } from "../services/user.service";
import { WeightService } from "../services/weight.service";
import { WorkoutService } from "../services/workout.service";
import type { IExerciseRepository, ExerciseDTO } from "../repositories/exercise.repository";
import type { IRoutineRepository } from "../repositories/routine.repository";
import type { IUserRepository, SafeUser } from "../repositories/user.repository";
import type { IWeightRepository } from "../repositories/weight.repository";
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
      return u.tokenVersion;
    },
    async bumpTokenVersion(id) {
      const u = [...usersMap.values()].find((x) => x.id === id);
      if (u) u.tokenVersion += 1;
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

  const newVersion = await service.changePassword(created.id, { current: "password123", next: "newpassword123" });
  const updated = await repo.findById(created.id);
  assert.equal(newVersion, 1);
  assert.equal(updated?.tokenVersion, 1);

  // Logout revocation bumps tokenVersion so previously captured tokens are invalidated
  await service.revokeSessions(created.id);
  assert.equal((await repo.findById(created.id))?.tokenVersion, 2);
});

test("WorkoutService enforces userId scoping (IDOR returns NOT_FOUND)", async () => {
  const owned = new Map<string, WorkoutWithDetails>([
    ["w1", { id: "w1", userId: "userA", date: new Date(), name: "Push", muscleGroups: "Chest", durationMin: 45, notes: null, sourceDayId: null, createdAt: new Date(), updatedAt: new Date(), exercises: [] }],
  ]);

  const workoutRepo: IWorkoutRepository = {
    async list() { return []; },
    async count() { return 0; },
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
  const baseWorkout = { date: "2026-12-01", muscleGroups: ["Chest"], exercises: [{ exerciseId: "ex1", sets: [{ weight: 50, reps: 10 }] }] };
  assert.equal(workoutSchema.safeParse({ ...baseWorkout, durationMin: 120 }).success, true);
  assert.equal(workoutSchema.safeParse({ ...baseWorkout, durationMin: 121 }).success, false);
});

test("shouldUseSecureCookie requires HTTPS in production while allowing plain HTTP on local/LAN mobile testing", () => {
  const hdrs = (map: Record<string, string>) => new Headers(map);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "192.168.1.15:3000" }), "development", "http://localhost:3000"), false);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "192.168.1.15:3000" }), "production", "http://localhost:3000"), false);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "localhost:3000" }), "production", "http://localhost:3000"), false);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "swayam-mac.local:3000" }), "production", "http://localhost:3000"), false);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "192.168.1.15:3000", "x-forwarded-proto": "https" }), "production", "http://localhost:3000"), true);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "ironlog.app" }), "production", "https://ironlog.app"), true);
  assert.equal(shouldUseSecureCookie(hdrs({ host: "ironlog.app", origin: "http://evil.com" }), "production", "https://ironlog.app"), true);
});

test("uid generates valid unique IDs even without crypto.randomUUID (plain-HTTP mobile browsers)", () => {
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const origCrypto = globalThis.crypto;
  try {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: { getRandomValues: origCrypto.getRandomValues.bind(origCrypto) },
    });
    const a = uid();
    const b = uid();
    assert.match(a, uuidRe);
    assert.match(b, uuidRe);
    assert.notEqual(a, b);
  } finally {
    Object.defineProperty(globalThis, "crypto", { configurable: true, value: origCrypto });
  }
});

test("JWT verifyToken rejects expired tokens, wrong secret, missing claims, wrong purpose, and short AUTH_SECRET", async () => {
  const secretKey = new TextEncoder().encode(process.env.AUTH_SECRET);
  const wrongKey = new TextEncoder().encode("completely-different-secret-key-at-least-32-chars!!");

  const expired = await new SignJWT({ ver: 0, typ: "session" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("usr_1")
    .setIssuer("ironlog")
    .setAudience("ironlog-app")
    .setIssuedAt(Math.floor(Date.now() / 1000) - 3600)
    .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
    .sign(secretKey);
  assert.equal(await verifyToken(expired), null);

  const wrongSig = await new SignJWT({ ver: 0, typ: "session" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("usr_1")
    .setIssuer("ironlog")
    .setAudience("ironlog-app")
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(wrongKey);
  assert.equal(await verifyToken(wrongSig), null);

  const missingExp = await new SignJWT({ ver: 0, typ: "session" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("usr_1")
    .setIssuer("ironlog")
    .setAudience("ironlog-app")
    .setIssuedAt()
    .sign(secretKey);
  assert.equal(await verifyToken(missingExp), null);

  const wrongPurpose = await new SignJWT({ ver: 0, typ: "reset" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("usr_1")
    .setIssuer("ironlog")
    .setAudience("ironlog-app")
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secretKey);
  assert.equal(await verifyToken(wrongPurpose), null);

  const badVer = await new SignJWT({ ver: -1, typ: "session" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("usr_1")
    .setIssuer("ironlog")
    .setAudience("ironlog-app")
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secretKey);
  assert.equal(await verifyToken(badVer), null);

  const savedSecret = process.env.AUTH_SECRET;
  try {
    process.env.AUTH_SECRET = "too-short";
    await assert.rejects(() => signToken("usr_1", 0), /AUTH_SECRET/);
  } finally {
    process.env.AUTH_SECRET = savedSecret;
  }
});

test("shouldUseSecureCookie cannot be downgraded by X-Forwarded-Proto when APP_URL is HTTPS", () => {
  const hdrs = new Headers({ host: "ironlog.app", "x-forwarded-proto": "http", forwarded: "proto=http" });
  assert.equal(shouldUseSecureCookie(hdrs, "production", "https://ironlog.app"), true);
});

test("OAuth origin resolution and message allowlists block host poisoning and query phishing", () => {
  assert.equal(resolveOAuthOrigin("https://evil.com", "evil.com", "https://ironlog.app", "production"), "https://ironlog.app");
  assert.equal(resolveOAuthOrigin("https://evil.com", "evil.com", undefined, "production"), null);
  assert.equal(resolveOAuthOrigin("http://192.168.1.5:3000", "192.168.1.5:3000", undefined, "production"), "http://192.168.1.5:3000");
  assert.equal(resolveOAuthOrigin("http://localhost:3000", "attacker.com", "javascript:alert(1)", "development"), null);

  assert.equal(sanitizeLoginError("Google sign-in was cancelled or could not be verified"), "Google sign-in was cancelled or could not be verified");
  assert.equal(sanitizeLoginError("Your account was hacked call evil.com"), undefined);
  assert.equal(sanitizeFlashMessage("Workout saved"), "Workout saved");
  assert.equal(sanitizeFlashMessage("Click evil phishing URL"), null);
});

test("Google OAuth refuses to overwrite an already-linked different googleId", async () => {
  const existing = { id: "u1", email: "user@example.com", name: "Alex", weightUnit: "kg", googleId: "sub_A", passwordHash: null, tokenVersion: 0 };
  const repo: IUserRepository = {
    async findById() { return existing; },
    async findAuthByEmail() { return existing; },
    async findHash() { return null; },
    async create() { throw new Error("unused"); },
    async upsertGoogleUser(d) {
      if (existing.googleId && existing.googleId !== d.googleId) {
        throw new AppError("This email is already linked to a different Google account.", "CONFLICT");
      }
      return { user: existing, isNew: false };
    },
    async update() { return existing; },
    async setPassword() { return 1; },
    async bumpTokenVersion() {},
  };
  const service = new UserService(repo, async () => {});
  await assert.rejects(
    () => service.loginWithGoogle({ googleId: "sub_B", email: "user@example.com", name: "Attacker" }),
    (err: unknown) => err instanceof AppError && err.code === "CONFLICT",
  );
});

test("Cross-user isolation holds across RoutineService, ExerciseService, WeightService, and AnalyticsService", async () => {
  const routineRepo: IRoutineRepository = {
    async list(userId) { return userId === "userA" ? [] : []; },
    async get(userId, id) { return userId === "userA" && id === "rA" ? { id: "rA", userId: "userA", name: "PPL", type: "PPL", isActive: true, createdAt: new Date(), days: [] } : null; },
    async getActive() { return null; },
    async create() { throw new Error("unused"); },
    async createBatch() {},
    async update(userId, id) { return userId === "userA" && id === "rA" ? null : null; },
    async delete(userId, id) { return userId === "userA" && id === "rA"; },
    async setActive(userId, id) { return userId === "userA" && id === "rA"; },
  };
  const exerciseList: ExerciseDTO[] = [
    { id: "ex_global", name: "Bench", primaryMuscle: "Chest", secondaryMuscles: [], equipment: "Barbell", instructions: null, isCustom: false },
    { id: "ex_A", name: "UserA Curl", primaryMuscle: "Biceps", secondaryMuscles: [], equipment: "Dumbbell", instructions: null, isCustom: true },
  ];
  const exRepo: IExerciseRepository = {
    async listAccessible(userId) { return userId === "userA" ? exerciseList : [exerciseList[0]]; },
    async accessibleIds(userId, ids) {
      const allowed = new Set(userId === "userA" ? ["ex_global", "ex_A"] : ["ex_global"]);
      return new Set(ids.filter((x) => allowed.has(x)));
    },
    async create() { throw new Error("unused"); },
    async deleteOwned(userId, id) {
      if (!(userId === "userA" && id === "ex_A")) throw new AppError("Exercise not found", "NOT_FOUND");
    },
    async globalIdsByName() { return new Map(); },
    async seedGlobal() { return 0; },
  };
  const exSvc = new ExerciseService(exRepo);
  const rtSvc = new RoutineService(routineRepo, exSvc);

  assert.equal(await rtSvc.get("userB", "rA"), null);
  await assert.rejects(() => rtSvc.delete("userB", "rA"), (e: unknown) => e instanceof AppError && e.code === "NOT_FOUND");
  await assert.rejects(() => rtSvc.activate("userB", "rA"), (e: unknown) => e instanceof AppError && e.code === "NOT_FOUND");
  await assert.rejects(
    () => rtSvc.update("userB", "rA", {
      name: "Hijack",
      type: "CUSTOM",
      days: [{ name: "Day 1", muscleGroups: ["Biceps"], exercises: [{ exerciseId: "ex_A", targetSets: 3, targetReps: "10" }] }],
    }),
    (e: unknown) => e instanceof AppError && e.code === "FORBIDDEN",
  );
  await assert.rejects(() => exSvc.delete("userB", "ex_A"), (e: unknown) => e instanceof AppError && e.code === "NOT_FOUND");

  const weightRepo: IWeightRepository = {
    async list(userId) { return userId === "userA" ? [{ id: "wtA", date: new Date("2026-12-01"), weight: 80, note: null }] : []; },
    async listRecent() { return []; },
    async listRange() { return []; },
    async create() { throw new Error("unused"); },
    async update(userId, id) { return userId === "userA" && id === "wtA"; },
    async delete(userId, id) { return userId === "userA" && id === "wtA"; },
  };
  const wtSvc = new WeightService(weightRepo);
  assert.equal((await wtSvc.list("userB")).length, 0);
  await assert.rejects(() => wtSvc.update("userB", "wtA", { date: "2026-12-01", weight: 75 }), (e: unknown) => e instanceof AppError && e.code === "NOT_FOUND");
  await assert.rejects(() => wtSvc.delete("userB", "wtA"), (e: unknown) => e instanceof AppError && e.code === "NOT_FOUND");

  const analyticsCalls: string[] = [];
  const analyticsWorkoutRepo: IWorkoutRepository = {
    async list() { return []; },
    async count() { return 0; },
    async listAnalytics(userId) { analyticsCalls.push(`w:${userId}`); return []; },
    async listDates(userId) { analyticsCalls.push(`d:${userId}`); return []; },
    async listPersonalRecords(userId) { analyticsCalls.push(`p:${userId}`); return []; },
    async dayOwned() { return false; },
    async get() { return null; },
    async create() { throw new Error("unused"); },
    async update() { return null; },
    async delete() { return false; },
  };
  const analyticsWeightRepo: IWeightRepository = {
    async list() { return []; },
    async listRecent(userId) { analyticsCalls.push(`wr:${userId}`); return []; },
    async listRange(userId) { analyticsCalls.push(`wrg:${userId}`); return []; },
    async create() { throw new Error("unused"); },
    async update() { return false; },
    async delete() { return false; },
  };
  const anSvc = new AnalyticsService(analyticsWorkoutRepo, analyticsWeightRepo);
  await anSvc.dashboard("userB");
  await anSvc.report("userB", { from: new Date("2026-12-01"), to: new Date("2026-12-10") });
  assert.deepEqual(analyticsCalls, ["w:userB", "d:userB", "wr:userB", "w:userB", "p:userB", "wrg:userB"]);
});

test("Strict schemas reject unexpected fields, oversized inputs, non-calendar dates, and non-string FormData files", () => {
  assert.equal(signupSchema.safeParse({ name: "A", email: "a@b.com", password: "password123", userId: "admin" }).success, false);
  assert.equal(loginSchema.safeParse({ email: "a@b.com", password: "pw", extra: true }).success, false);
  assert.equal(profileSchema.safeParse({ name: "A", weightUnit: "kg", role: "admin" }).success, false);
  assert.equal(exerciseSchema.safeParse({ name: "Curl", primaryMuscle: "Biceps", equipment: "Dumbbell", userId: null }).success, false);
  assert.equal(weightSchema.safeParse({ date: "2026-12-01", weight: true }).success, false);
  assert.equal(weightSchema.safeParse({ date: "2026-02-30", weight: "80" }).success, false);
  assert.equal(workoutSchema.safeParse({ date: "2026-02-30", muscleGroups: [], exercises: [{ exerciseId: "ex1", sets: [{ weight: 10, reps: 5 }] }] }).success, false);
  assert.equal(routineSchema.safeParse({ name: "R", type: "CUSTOM", extra: 1, days: [{ name: "D1", muscleGroups: [], exercises: [] }] }).success, false);
  assert.equal(idSchema.safeParse("x".repeat(129)).success, false);
  assert.equal(signupSchema.safeParse({ name: "A", email: `${"a".repeat(250)}@b.com`, password: "password123" }).success, false);

  const customRange = resolveRange("custom", "2026-02-30", "2026-03-10", new Date("2026-12-10T00:00:00Z"));
  assert.equal(customRange.key, "month");
  const hugeRange = resolveRange("custom", "2000-01-01", "2026-12-01", new Date("2026-12-10T00:00:00Z"));
  assert.equal(hugeRange.key, "month");

  const fd = new FormData();
  fd.set("name", "Alex");
  fd.set("weight", new File(["x"], "x.txt"));
  fd.append("secondaryMuscles", "Chest");
  fd.append("secondaryMuscles", new File(["y"], "y.txt"));
  assert.equal(formText(fd, "name"), "Alex");
  assert.equal(formText(fd, "weight"), "");
  assert.deepEqual(formTextList(fd, "secondaryMuscles"), ["Chest"]);
});

test("Rate limiter keeps active lock keys when store saturates and normalizes client IP headers", () => {
  resetRateLimitStore();
  const t0 = 2_000_000;
  checkRateLimit("login:acct:victim@example.com", 2, 60_000, t0);
  checkRateLimit("login:acct:victim@example.com", 2, 60_000, t0 + 1);
  // Flood store beyond 10,000 filler keys while victim key keeps firing
  for (let i = 0; i < 10_050; i++) {
    if (i % 500 === 0) {
      assert.throws(() => checkRateLimit("login:acct:victim@example.com", 2, 60_000, t0 + 2));
    }
    checkRateLimit(`filler:${i}`, 5, 60_000, t0 + 2);
  }
  assert.throws(
    () => checkRateLimit("login:acct:victim@example.com", 2, 60_000, t0 + 3),
    (e: unknown) => e instanceof AppError && e.code === "UNAUTHORIZED",
  );

  assert.equal(getClientIp(new Headers({ "x-vercel-forwarded-for": "203.0.113.9", "x-forwarded-for": "1.2.3.4" })), "203.0.113.9");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" })), "198.51.100.2");
});
