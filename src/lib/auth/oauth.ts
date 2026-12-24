import { timingSafeEqual } from "node:crypto";

export const OAUTH_STATE_COOKIE = "gt_oauth_state";
export const OAUTH_VERIFIER_COOKIE = "gt_oauth_verifier";
export const OAUTH_NONCE_COOKIE = "gt_oauth_nonce";

const PRIVATE_HOST_RE = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[^.]+\.local)(:\d+)?$/i;

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/**
 * Resolves the trusted application origin for OAuth redirects and callback URLs.
 * Prefers configured APP_URL; rejects untrusted Host/X-Forwarded-Host origins in production.
 */
export function resolveOAuthOrigin(
  reqOrigin: string,
  hostHeader: string | null,
  envUrl = process.env.APP_URL,
  nodeEnv = process.env.NODE_ENV,
): string | null {
  if (envUrl && envUrl.trim()) {
    try {
      const u = new URL(envUrl.trim());
      if ((u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password) {
        return u.origin;
      }
    } catch {
      return null;
    }
    return null;
  }

  try {
    const reqUrl = new URL(reqOrigin);
    if (reqUrl.protocol !== "http:" && reqUrl.protocol !== "https:") return null;
    const host = (hostHeader ?? "").trim().toLowerCase();
    if (nodeEnv !== "production" && host === reqUrl.host.toLowerCase()) {
      return reqUrl.origin;
    }
    if (host && host === reqUrl.host.toLowerCase() && PRIVATE_HOST_RE.test(host)) {
      return reqUrl.origin;
    }
  } catch {
    return null;
  }
  return null;
}
