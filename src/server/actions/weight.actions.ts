"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { formText, idSchema } from "@/lib/validation/schemas";
import { weights } from "../container";

export async function addWeight(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    return weights.create(user.id, {
      date: formText(fd, "date"),
      weight: formText(fd, "weight"),
      note: formText(fd, "note"),
    });
  }, "Weight saved");
  if (res.ok) {
    revalidatePath("/weight");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
export async function updateWeight(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    return weights.update(user.id, idSchema.parse(fd.get("id")), {
      date: formText(fd, "date"),
      weight: formText(fd, "weight"),
      note: formText(fd, "note"),
    });
  }, "Entry updated");
  if (res.ok) {
    revalidatePath("/weight");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
export async function deleteWeight(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    return weights.delete(user.id, idSchema.parse(fd.get("id")));
  }, "Entry deleted");
  if (res.ok) {
    revalidatePath("/weight");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
