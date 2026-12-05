import { AppError } from "@/lib/errors";
import { workoutSchema } from "@/lib/validation/schemas";
import type { IWorkoutRepository } from "../repositories/workout.repository";
import type { ExerciseService } from "./exercise.service";

export class WorkoutService {
  constructor(private workouts: IWorkoutRepository, private exercises: Pick<ExerciseService, "accessibleIds">) {}

  private async parse(userId: string, raw: unknown) {
    const input = workoutSchema.parse(raw);
    const ids = [...new Set(input.exercises.map((e) => e.exerciseId))];
    if ((await this.exercises.accessibleIds(userId, ids)).size !== ids.length) throw new AppError("One of the exercises is no longer available", "FORBIDDEN");
    return input;
  }
  async create(userId: string, raw: unknown) { return this.workouts.create(userId, await this.parse(userId, raw)); }
  async update(userId: string, id: string, raw: unknown) {
    const w = await this.workouts.update(userId, id, await this.parse(userId, raw));
    if (!w) throw new AppError("Workout not found", "NOT_FOUND");
    return w;
  }
  async delete(userId: string, id: string) {
    if (!(await this.workouts.delete(userId, id))) throw new AppError("Workout not found", "NOT_FOUND");
  }
  get(userId: string, id: string) { return this.workouts.get(userId, id); }
  async page(userId: string, page: number, size = 15) {
    const [items, total] = await Promise.all([this.workouts.list(userId, { take: size, skip: (page - 1) * size }), this.workouts.count(userId)]);
    return { items, total, pages: Math.max(1, Math.ceil(total / size)) };
  }
}
