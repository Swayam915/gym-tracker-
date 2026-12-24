"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { run } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import { formText } from "@/lib/validation/schemas";
import { users } from "../container";

export async function signup(fd: FormData) {
  const res = await run(async () => {
    const ip = getClientIp(await headers());
    checkRateLimit(`signup:${ip}`, 10, 15 * 60_000);
    const user = await users.signup({
      name: formText(fd, "name"),
      email: formText(fd, "email"),
      password: formText(fd, "password"),
    });
    await createSession(user.id, user.tokenVersion);
  });
  if (res.ok) redirect("/dashboard?msg=Welcome! Your starter routines are ready");
  return res;
}

export async function login(fd: FormData) {
  const res = await run(async () => {
    const ip = getClientIp(await headers());
    const email = formText(fd, "email").trim().toLowerCase().slice(0, 254);
    checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60_000);
    if (email) checkRateLimit(`login:acct:${email}`, 25, 15 * 60_000);
    const user = await users.login({
      email: formText(fd, "email"),
      password: formText(fd, "password"),
    });
    await createSession(user.id, user.tokenVersion);
  });
  if (res.ok) redirect("/dashboard");
  return res;
}

export async function logout() {
  const user = await getCurrentUser();
  if (user) await users.revokeSessions(user.id);
  await destroySession();
  redirect("/login");
}
