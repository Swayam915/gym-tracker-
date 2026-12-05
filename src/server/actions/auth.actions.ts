"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { createSession, destroySession } from "@/lib/auth/session";
import { users } from "../container";

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function signup(fd: FormData) {
  const res = await run(async () => {
    const ip = await clientIp();
    checkRateLimit(`signup:${ip}`, 10, 15 * 60_000);
    const user = await users.signup(Object.fromEntries(fd));
    await createSession(user.id, user.tokenVersion);
  });
  if (res.ok) redirect("/dashboard?msg=Welcome! Your starter routines are ready");
  return res;
}

export async function login(fd: FormData) {
  const res = await run(async () => {
    const ip = await clientIp();
    const email = String(fd.get("email") ?? "").trim().toLowerCase();
    checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60_000);
    const user = await users.login(Object.fromEntries(fd));
    await createSession(user.id, user.tokenVersion);
  });
  if (res.ok) redirect("/dashboard");
  return res;
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
