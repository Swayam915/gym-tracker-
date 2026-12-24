import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "gt_session";
export const SESSION_DAYS = 7;
const JWT_ISSUER = "ironlog";
const JWT_AUDIENCE = "ironlog-app";

const JWT_PURPOSE = "session";

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  return new TextEncoder().encode(s);
}

export async function signToken(userId: string, tokenVersion = 0) {
  return new SignJWT({ ver: tokenVersion, typ: JWT_PURPOSE })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
}

export async function verifyToken(token: string): Promise<{ userId: string; tokenVersion: number } | null> {
  const k = key();
  try {
    const { payload } = await jwtVerify(token, k, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      requiredClaims: ["sub", "exp", "iat", "ver", "typ"],
    });
    if (payload.typ !== JWT_PURPOSE) return null;
    if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) return null;
    if (typeof payload.ver !== "number" || !Number.isInteger(payload.ver) || payload.ver < 0) return null;
    return { userId: payload.sub, tokenVersion: payload.ver };
  } catch {
    return null;
  }
}
