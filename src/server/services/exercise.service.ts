import { splitCsv } from "@/lib/constants";
import { exerciseSchema, idSchema } from "@/lib/validation/schemas";
import { STARTER_EXERCISES } from "@/lib/data/starter-exercises";
import type { IExerciseRepository } from "../repositories/exercise.repository";

export class ExerciseService {
  constructor(private repo: IExerciseRepository) {}

  /** Portable (SQLite + Postgres) in-memory filtering; the library is a few hundred rows at most. */
  async list(userId: string, f: { q?: string; muscle?: string; equipment?: string } = {}) {
    const q = f.q?.trim().toLowerCase();
    return (await this.repo.listAccessible(userId)).filter(
      (e) => (!q || e.name.toLowerCase().includes(q)) && (!f.muscle || e.primaryMuscle === f.muscle || e.secondaryMuscles.includes(f.muscle)) && (!f.equipment || e.equipment === f.equipment),
    );
  }
  create(userId: string, raw: unknown) { return this.repo.create(userId, exerciseSchema.parse(raw)); }
  delete(userId: string, id: string) { return this.repo.deleteOwned(userId, idSchema.parse(id)); }
  accessibleIds(userId: string, ids: string[]) { return this.repo.accessibleIds(userId, ids); }

  /** Idempotent: inserts any missing built-in exercises. */
  ensureStarterExercises() {
    return this.repo.seedGlobal(STARTER_EXERCISES.map(([name, primaryMuscle, sec, equipment, instructions]) => ({
      name, primaryMuscle, secondaryMuscles: splitCsv(sec), equipment, instructions,
    })));
  }
  globalIdsByName(names: string[]) { return this.repo.globalIdsByName(names); }
}
