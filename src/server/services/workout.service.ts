import { AppError } from "@/lib/errors";
import { idSchema, workoutSchema } from "@/lib/validation/schemas";
import type { IWorkoutRepository } from "../repositories/workout.repository";
import type { ExerciseService } from "./exercise.service";

export class WorkoutService {
  constructor(private workouts: IWorkoutRepository, private exercises: Pick<ExerciseService, "accessibleIds">) {}

  private async parse(userId: string, raw: unknown) {
    const input = workoutSchema.parse(raw);
    const ids = [...new Set(input.exercises.map((e) => e.exerciseId))];
    const [accessible, dayOk] = await Promise.all([
      this.exercises.accessibleIds(userId, ids),
      input.sourceDayId ? this.workouts.dayOwned(userId, input.sourceDayId) : Promise.resolve(true),
    ]);
    if (accessible.size !== ids.length) throw new AppError("One of the exercises is no longer available", "FORBIDDEN");
    if (!dayOk) throw new AppError("Routine day not found", "FORBIDDEN");
    return input;
  }
  async create(userId: string, raw: unknown) { return this.workouts.create(userId, await this.parse(userId, raw)); }
  async update(userId: string, id: string, raw: unknown) {
    const safeId = idSchema.parse(id);
    const w = await this.workouts.update(userId, safeId, await this.parse(userId, raw));
    if (!w) throw new AppError("Workout not found", "NOT_FOUND");
    return w;
  }
  async delete(userId: string, id: string) {
    if (!(await this.workouts.delete(userId, idSchema.parse(id)))) throw new AppError("Workout not found", "NOT_FOUND");
  }
  get(userId: string, id: string) {
    const parsed = idSchema.safeParse(id);
    return parsed.success ? this.workouts.get(userId, parsed.data) : Promise.resolve(null);
  }
  history(userId: string, range?: { from?: Date; to?: Date }) { return this.workouts.listAnalytics(userId, range); }
  async page(userId: string, page: number, size = 15) {
    const safePage = Math.max(1, Math.min(10_000, Math.trunc(page) || 1));
    const safeSize = Math.max(1, Math.min(100, Math.trunc(size) || 15));
    const [items, total] = await Promise.all([this.workouts.list(userId, { take: safeSize, skip: (safePage - 1) * safeSize }), this.workouts.count(userId)]);
    return { items, total, pages: Math.max(1, Math.ceil(total / safeSize)) };
  }
}
