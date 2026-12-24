import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { shouldUseSecureCookie } from "@/lib/auth/cookie";
import { OAUTH_NONCE_COOKIE, OAUTH_STATE_COOKIE, OAUTH_VERIFIER_COOKIE, resolveOAuthOrigin } from "@/lib/auth/oauth";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  const appUrl = resolveOAuthOrigin(req.nextUrl.origin, req.headers.get("host"));
  if (!appUrl) {
    return NextResponse.json({ error: "Application origin is not configured." }, { status: 400, headers: NO_STORE });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(new URL("/login?err=Google+sign-in+is+not+configured", appUrl), { headers: NO_STORE });
  }

  const ip = getClientIp(req.headers);
  try {
    checkRateLimit(`oauth:start:${ip}`, 20, 15 * 60_000);
  } catch {
    return NextResponse.redirect(new URL("/login?err=Too+many+attempts.+Try+again+shortly.", appUrl), { headers: NO_STORE });
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", `${appUrl}/api/auth/google/callback`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("nonce", nonce);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  const res = NextResponse.redirect(authUrl, { headers: NO_STORE });
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(req.headers),
    path: "/api/auth/google",
    maxAge: 600,
  };
  res.cookies.set(OAUTH_STATE_COOKIE, state, cookieOpts);
  res.cookies.set(OAUTH_VERIFIER_COOKIE, verifier, cookieOpts);
  res.cookies.set(OAUTH_NONCE_COOKIE, nonce, cookieOpts);
  return res;
}
