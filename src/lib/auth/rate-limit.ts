import { AppError } from "@/lib/errors";

type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();
const MAX_ENTRIES = 10_000;

/**
 * Simple in-memory sliding/fixed-window rate limiter for single-instance deployments.
 * For multi-instance horizontal scaling, swap the backing store for Redis.
 */
export function checkRateLimit(key: string, max: number, windowMs: number, now = Date.now()): void {
  if (store.size > MAX_ENTRIES) {
    for (const [k, v] of store) {
      if (v.resetAt <= now) store.delete(k);
    }
    if (store.size > MAX_ENTRIES) store.clear();
  }

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= max) {
    const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    throw new AppError(`Too many attempts. Try again in ${retrySec}s.`, "UNAUTHORIZED");
  }

  existing.count += 1;
}

export function resetRateLimitStore(): void {
  store.clear();
}
