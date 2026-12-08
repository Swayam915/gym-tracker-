import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { createSession } from "@/lib/auth/session";
import { users } from "@/server/container";

export const dynamic = "force-dynamic";

const OAUTH_STATE_COOKIE = "gt_oauth_state";
const OAUTH_VERIFIER_COOKIE = "gt_oauth_verifier";
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

function failRedirect(appUrl: string, message: string) {
  const res = NextResponse.redirect(new URL(`/login?err=${encodeURIComponent(message)}`, appUrl));
  res.cookies.delete({ name: OAUTH_STATE_COOKIE, path: "/api/auth/google" });
  res.cookies.delete({ name: OAUTH_VERIFIER_COOKIE, path: "/api/auth/google" });
  return res;
}

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = process.env.APP_URL || req.nextUrl.origin;

  if (!clientId || !clientSecret) {
    return failRedirect(appUrl, "Google sign-in is not configured");
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  try {
    checkRateLimit(`oauth:cb:${ip}`, 20, 15 * 60_000);
  } catch {
    return failRedirect(appUrl, "Too many attempts. Try again shortly.");
  }

  const { searchParams } = req.nextUrl;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const verifier = req.cookies.get(OAUTH_VERIFIER_COOKIE)?.value;

  if (oauthError || !code || !state || !cookieState || !verifier || !safeEqual(state, cookieState)) {
    return failRedirect(appUrl, "Google sign-in was cancelled or could not be verified");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!tokenRes.ok) {
      return failRedirect(appUrl, "Google sign-in failed. Please try again.");
    }

    const tokenData = (await tokenRes.json()) as { id_token?: unknown };
    if (typeof tokenData.id_token !== "string") {
      return failRedirect(appUrl, "Google sign-in failed. Please try again.");
    }

    const { payload } = await jwtVerify(tokenData.id_token, GOOGLE_JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: clientId,
    });

    const sub = typeof payload.sub === "string" ? payload.sub : null;
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : null;
    const emailVerified = payload.email_verified === true;
    const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim().slice(0, 60) : "Lifter";

    if (!sub || !email || !emailVerified) {
      return failRedirect(appUrl, "Your Google account email must be verified");
    }

    const { user, isNew } = await users.loginWithGoogle({ googleId: sub, email, name });
    await createSession(user.id, user.tokenVersion);

    const dest = isNew ? "/dashboard?msg=Welcome!+Your+starter+routines+are+ready" : "/dashboard";
    const res = NextResponse.redirect(new URL(dest, appUrl));
    res.cookies.delete({ name: OAUTH_STATE_COOKIE, path: "/api/auth/google" });
    res.cookies.delete({ name: OAUTH_VERIFIER_COOKIE, path: "/api/auth/google" });
    return res;
  } catch {
    return failRedirect(appUrl, "Google sign-in failed. Please try again.");
  }
}
