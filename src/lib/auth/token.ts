import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "gt_session";
export const SESSION_DAYS = 7;
const JWT_ISSUER = "ironlog";
const JWT_AUDIENCE = "ironlog-app";

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  return new TextEncoder().encode(s);
}

export const signToken = (userId: string, tokenVersion = 0) =>
  new SignJWT({ ver: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());

export async function verifyToken(token: string): Promise<{ userId: string; tokenVersion: number } | null> {
  const k = key();
  try {
    const { payload } = await jwtVerify(token, k, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (!payload.sub) return null;
    const tokenVersion = typeof payload.ver === "number" ? payload.ver : 0;
    return { userId: payload.sub, tokenVersion };
  } catch {
    return null;
  }
}
