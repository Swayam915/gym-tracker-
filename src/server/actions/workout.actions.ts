"use server";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/errors";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { idSchema } from "@/lib/validation/schemas";
import { workouts } from "../container";

export async function saveWorkout(input: unknown, id?: string) {
  const user = await requireUser();
  const res = await run(async () => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    const w = id ? await workouts.update(user.id, idSchema.parse(id), input) : await workouts.create(user.id, input);
    return w.id;
  }, id ? "Workout updated" : "Workout saved");
  if (res.ok) {
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/calendar");
    revalidatePath("/analytics");
  }
  return res;
}

export async function deleteWorkout(id: string) {
  const user = await requireUser();
  const res = await run(() => {
    checkRateLimit(`write:${user.id}`, 60, 60_000);
    return workouts.delete(user.id, idSchema.parse(id));
  }, "Workout deleted");
  if (res.ok) {
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/calendar");
    revalidatePath("/analytics");
  }
  return res;
}
