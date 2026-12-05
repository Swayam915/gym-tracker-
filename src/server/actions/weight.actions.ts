"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { requireUser } from "@/lib/auth/session";
import { weights } from "../container";

export async function addWeight(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => weights.create(user.id, Object.fromEntries(fd)), "Weight saved");
  if (res.ok) {
    revalidatePath("/weight");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
export async function updateWeight(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => weights.update(user.id, String(fd.get("id")), Object.fromEntries(fd)), "Entry updated");
  if (res.ok) {
    revalidatePath("/weight");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
export async function deleteWeight(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => weights.delete(user.id, String(fd.get("id"))), "Entry deleted");
  if (res.ok) {
    revalidatePath("/weight");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
