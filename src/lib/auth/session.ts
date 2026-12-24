import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { shouldUseSecureCookie } from "./cookie";
import { SESSION_COOKIE, SESSION_DAYS, signToken, verifyToken } from "./token";
import { users } from "@/server/container";

export async function createSession(userId: string, tokenVersion = 0) {
  const [cookieStore, hdrs] = await Promise.all([cookies(), headers()]);
  cookieStore.set(SESSION_COOKIE, await signToken(userId, tokenVersion), {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(hdrs),
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}
export const destroySession = async () => {
  const [cookieStore, hdrs] = await Promise.all([cookies(), headers()]);
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(hdrs),
    path: "/",
    maxAge: 0,
  });
};

export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const parsed = token ? await verifyToken(token) : null;
  if (!parsed) return null;
  const user = await users.findById(parsed.userId);
  if (!user || user.tokenVersion !== parsed.tokenVersion) return null;
  return user;
});

/** Every server action and page calls this first; the returned id scopes every query. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
