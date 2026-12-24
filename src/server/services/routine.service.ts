import { AppError } from "@/lib/errors";
import { idSchema, routineSchema, type RoutineInput } from "@/lib/validation/schemas";
import { STARTER_ROUTINES } from "@/lib/data/starter-routines";
import type { IRoutineRepository } from "../repositories/routine.repository";
import type { ExerciseService } from "./exercise.service";

export class RoutineService {
  constructor(private repo: IRoutineRepository, private exercises: Pick<ExerciseService, "accessibleIds" | "globalIdsByName" | "ensureStarterExercises">) {}

  list(userId: string) { return this.repo.list(userId); }
  get(userId: string, id: string) {
    const parsed = idSchema.safeParse(id);
    return parsed.success ? this.repo.get(userId, parsed.data) : Promise.resolve(null);
  }
  active(userId: string) { return this.repo.getActive(userId); }

  private async parse(userId: string, raw: unknown) {
    const input = routineSchema.parse(raw);
    const ids = [...new Set(input.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))];
    if ((await this.exercises.accessibleIds(userId, ids)).size !== ids.length) throw new AppError("One of the exercises is no longer available", "FORBIDDEN");
    return input;
  }
  async create(userId: string, raw: unknown) { return this.repo.create(userId, await this.parse(userId, raw), (await this.repo.list(userId)).length === 0); }
  async update(userId: string, id: string, raw: unknown) {
    const r = await this.repo.update(userId, idSchema.parse(id), await this.parse(userId, raw));
    if (!r) throw new AppError("Routine not found", "NOT_FOUND");
    return r;
  }
  async delete(userId: string, id: string) { if (!(await this.repo.delete(userId, idSchema.parse(id)))) throw new AppError("Routine not found", "NOT_FOUND"); }
  async activate(userId: string, id: string) { if (!(await this.repo.setActive(userId, idSchema.parse(id)))) throw new AppError("Routine not found", "NOT_FOUND"); }

  /** Gives a new user editable Push/Pull/Legs and Bro Split templates; PPL starts active. */
  async createStarters(userId: string) {
    await this.exercises.ensureStarterExercises();
    const names = [...new Set(STARTER_ROUTINES.flatMap((r) => r.days.flatMap((d) => d.exercises.map((e) => e[0]))))];
    const ids = await this.exercises.globalIdsByName(names);
    
    // Build all routines first, then batch create them
    const routines: RoutineInput[] = STARTER_ROUTINES.map((r) => ({
      name: r.name,
      type: r.type,
      days: r.days.map((d) => ({
        name: d.name,
        muscleGroups: d.muscleGroups as RoutineInput["days"][number]["muscleGroups"],
        exercises: d.exercises
          .filter(([n]) => ids.has(n))
          .map(([n, sets, reps]) => ({
            exerciseId: ids.get(n)!,
            targetSets: sets,
            targetReps: reps,
            targetWeight: null,
          })),
      })),
    }));
    
    // Batch create all routines in a single transaction - much faster
    await this.repo.createBatch(userId, routines);
  }
}
