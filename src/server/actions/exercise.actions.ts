"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { requireUser } from "@/lib/auth/session";
import { idSchema } from "@/lib/validation/schemas";
import { exercises } from "../container";

export async function createExercise(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => exercises.create(user.id, {
    name: fd.get("name"), primaryMuscle: fd.get("primaryMuscle"), equipment: fd.get("equipment"),
    secondaryMuscles: fd.getAll("secondaryMuscles"), instructions: fd.get("instructions") ?? "",
  }), "Exercise added");
  if (res.ok) {
    revalidatePath("/exercises");
    revalidatePath("/workouts/new");
    revalidatePath("/routines");
  }
  return res;
}
export async function deleteExercise(fd: FormData) {
  const user = await requireUser();
  const res = await run(() => exercises.delete(user.id, idSchema.parse(fd.get("id"))), "Exercise deleted");
  if (res.ok) {
    revalidatePath("/exercises");
    revalidatePath("/workouts/new");
    revalidatePath("/routines");
  }
  return res;
}
