"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { requireUser } from "@/lib/auth/session";
import { idSchema } from "@/lib/validation/schemas";
import { routines } from "../container";

export async function saveRoutine(input: unknown, id?: string) {
  const user = await requireUser();
  const res = await run(async () => (id ? await routines.update(user.id, idSchema.parse(id), input) : await routines.create(user.id, input)).id, "Routine saved");
  if (res.ok) {
    revalidatePath("/routines");
    revalidatePath("/workouts/new");
    revalidatePath("/dashboard");
  }
  return res;
}
export async function deleteRoutine(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => routines.delete(user.id, idSchema.parse(fd.get("id"))), "Routine deleted");
  if (res.ok) {
    revalidatePath("/routines");
    revalidatePath("/workouts/new");
    revalidatePath("/dashboard");
  }
  return res;
}
export async function activateRoutine(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => routines.activate(user.id, idSchema.parse(fd.get("id"))), "Active routine updated");
  if (res.ok) {
    revalidatePath("/routines");
    revalidatePath("/workouts/new");
    revalidatePath("/dashboard");
  }
  return res;
}
