"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { formText, formTextList, idSchema } from "@/lib/validation/schemas";
import { exercises } from "../container";

export async function createExercise(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    return exercises.create(user.id, {
      name: formText(fd, "name"),
      primaryMuscle: formText(fd, "primaryMuscle"),
      equipment: formText(fd, "equipment"),
      secondaryMuscles: formTextList(fd, "secondaryMuscles"),
      instructions: formText(fd, "instructions"),
    });
  }, "Exercise added");
  if (res.ok) {
    revalidatePath("/exercises");
    revalidatePath("/workouts/new");
    revalidatePath("/routines");
  }
  return res;
}
export async function deleteExercise(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    return exercises.delete(user.id, idSchema.parse(fd.get("id")));
  }, "Exercise deleted");
  if (res.ok) {
    revalidatePath("/exercises");
    revalidatePath("/workouts/new");
    revalidatePath("/routines");
  }
  return res;
}
