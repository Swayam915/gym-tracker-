"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { requireUser } from "@/lib/auth/session";
import { workouts } from "../container";

export async function saveWorkout(input: unknown, id?: string) {
  const user = await requireUser();
  const res = await run(async () => {
    const w = id ? await workouts.update(user.id, id, input) : await workouts.create(user.id, input);
    return w.id;
  }, id ? "Workout updated" : "Workout saved");
  if (res.ok) {
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}

export async function deleteWorkout(id: string) {
  const user = await requireUser();
  const res = await run(() => workouts.delete(user.id, id), "Workout deleted");
  if (res.ok) {
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
  }
  return res;
}
