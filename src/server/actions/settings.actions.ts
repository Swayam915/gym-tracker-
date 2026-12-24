"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { createSession, requireUser } from "@/lib/auth/session";
import { formText } from "@/lib/validation/schemas";
import { users } from "../container";

export async function updateProfile(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`profile:${user.id}`, 30, 15 * 60_000);
    return users.updateProfile(user.id, {
      name: formText(fd, "name"),
      weightUnit: formText(fd, "weightUnit"),
    });
  }, "Profile updated");
  if (res.ok) revalidatePath("/settings");
  return res;
}
export async function changePassword(fd: FormData) {
  const user = await requireUser();
  return run(async () => {
    checkRateLimit(`pw:${user.id}`, 5, 15 * 60_000);
    const newVersion = await users.changePassword(user.id, {
      current: formText(fd, "current"),
      next: formText(fd, "next"),
    });
    await createSession(user.id, newVersion);
  }, "Password changed");
}
