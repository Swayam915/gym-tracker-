import { NextResponse, type NextRequest } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { AppError } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { shouldUseSecureCookie } from "@/lib/auth/cookie";
import {
  OAUTH_NONCE_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  resolveOAuthOrigin,
  safeEqual,
} from "@/lib/auth/oauth";
import { createSession } from "@/lib/auth/session";
import { sanitizeLoginError } from "@/lib/messages";
import { users } from "@/server/container";

export const dynamic = "force-dynamic";

const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const NO_STORE = { "Cache-Control": "no-store" };

function clearOAuthCookies(res: NextResponse, secure: boolean) {
  const clearOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/api/auth/google",
    maxAge: 0,
  };
  res.cookies.set(OAUTH_STATE_COOKIE, "", clearOpts);
  res.cookies.set(OAUTH_VERIFIER_COOKIE, "", clearOpts);
  res.cookies.set(OAUTH_NONCE_COOKIE, "", clearOpts);
}

function failRedirect(appUrl: string, message: string, secure: boolean) {
  const safeMessage = sanitizeLoginError(message) ?? "Google sign-in failed. Please try again.";
  const res = NextResponse.redirect(new URL(`/login?err=${encodeURIComponent(safeMessage)}`, appUrl), {
    headers: NO_STORE,
  });
  clearOAuthCookies(res, secure);
  return res;
}

export async function GET(req: NextRequest) {
  const appUrl = resolveOAuthOrigin(req.nextUrl.origin, req.headers.get("host"));
  const secure = shouldUseSecureCookie(req.headers);
  if (!appUrl) {
    const res = NextResponse.json({ error: "Application origin is not configured." }, { status: 400, headers: NO_STORE });
    clearOAuthCookies(res, secure);
    return res;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return failRedirect(appUrl, "Google sign-in is not configured", secure);
  }

  const ip = getClientIp(req.headers);
  try {
    checkRateLimit(`oauth:cb:${ip}`, 20, 15 * 60_000);
  } catch {
    return failRedirect(appUrl, "Too many attempts. Try again shortly.", secure);
  }

  const { searchParams } = req.nextUrl;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const verifier = req.cookies.get(OAUTH_VERIFIER_COOKIE)?.value;
  const cookieNonce = req.cookies.get(OAUTH_NONCE_COOKIE)?.value;

  if (
    oauthError ||
    !code ||
    !state ||
    !cookieState ||
    !verifier ||
    !cookieNonce ||
    !safeEqual(state, cookieState)
  ) {
    return failRedirect(appUrl, "Google sign-in was cancelled or could not be verified", secure);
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
      return failRedirect(appUrl, "Google sign-in failed. Please try again.", secure);
    }

    const tokenData = (await tokenRes.json()) as { id_token?: unknown };
    if (typeof tokenData.id_token !== "string") {
      return failRedirect(appUrl, "Google sign-in failed. Please try again.", secure);
    }

    const { payload } = await jwtVerify(tokenData.id_token, GOOGLE_JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: clientId,
      requiredClaims: ["sub", "exp", "iat", "nonce"],
    });

    if (typeof payload.nonce !== "string" || !safeEqual(payload.nonce, cookieNonce)) {
      return failRedirect(appUrl, "Google sign-in was cancelled or could not be verified", secure);
    }

    const sub = typeof payload.sub === "string" ? payload.sub : null;
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : null;
    const emailVerified = payload.email_verified === true;
    const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim().slice(0, 60) : "Lifter";

    if (!sub || !email || !emailVerified) {
      return failRedirect(appUrl, "Your Google account email must be verified", secure);
    }

    const { user, isNew } = await users.loginWithGoogle({ googleId: sub, email, name });
    await createSession(user.id, user.tokenVersion);

    const dest = isNew ? "/dashboard?msg=Welcome!+Your+starter+routines+are+ready" : "/dashboard";
    const res = NextResponse.redirect(new URL(dest, appUrl), { headers: NO_STORE });
    clearOAuthCookies(res, secure);
    return res;
  } catch (err) {
    if (err instanceof AppError && err.code === "CONFLICT") {
      return failRedirect(appUrl, err.message, secure);
    }
    return failRedirect(appUrl, "Google sign-in failed. Please try again.", secure);
  }
}
