"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { users } from "../container";

export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => users.updateProfile(user.id, Object.fromEntries(fd)), "Profile updated");
  if (res.ok) revalidatePath("/settings");
  return res;
}
export async function changePassword(fd: FormData) {
  const user = await requireUser();
  return run(async () => {
    checkRateLimit(`pw:${user.id}`, 5, 15 * 60_000);
    await users.changePassword(user.id, { current: fd.get("current"), next: fd.get("next") });
  }, "Password changed");
}
