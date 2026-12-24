import { AppError } from "@/lib/errors";

type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();
const MAX_ENTRIES = 10_000;

/**
 * Simple in-memory sliding/fixed-window rate limiter for single-instance deployments.
 * For multi-instance horizontal scaling, swap the backing store for Redis.
 */
export function checkRateLimit(key: string, max: number, windowMs: number, now = Date.now()): void {
  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    if (!existing && store.size >= MAX_ENTRIES) {
      for (const [k, v] of store) {
        if (v.resetAt <= now) store.delete(k);
      }
      for (const oldestKey of store.keys()) {
        if (store.size < MAX_ENTRIES) break;
        store.delete(oldestKey);
      }
    }
    store.delete(key);
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  // Refresh LRU recency before limit checks so actively contested lockouts aren't evicted by idle filler keys
  store.delete(key);
  store.set(key, existing);

  if (existing.count >= max) {
    const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    throw new AppError(`Too many attempts. Try again in ${retrySec}s.`, "UNAUTHORIZED");
  }

  existing.count += 1;
}

export function getClientIp(hdrs: { get(name: string): string | null }): string {
  const raw =
    hdrs.get("x-vercel-forwarded-for")?.split(",")[0] ||
    hdrs.get("cf-connecting-ip") ||
    hdrs.get("x-real-ip") ||
    hdrs.get("x-forwarded-for")?.split(",")[0] ||
    "unknown";
  const cleaned = raw.trim().replace(/[^a-fA-F0-9.:_-]/g, "").slice(0, 64);
  return cleaned || "unknown";
}

export function resetRateLimitStore(): void {
  store.clear();
}
