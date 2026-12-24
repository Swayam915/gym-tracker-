import { Prisma, type PrismaClient } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { AppError } from "@/lib/errors";
import { splitCsv, joinCsv } from "@/lib/constants";

export type ExerciseDTO = {
  id: string; name: string; primaryMuscle: string; secondaryMuscles: string[];
  equipment: string; instructions: string | null; isCustom: boolean;
};
type NewExercise = { name: string; primaryMuscle: string; secondaryMuscles: string[]; equipment: string; instructions?: string };

export interface IExerciseRepository {
  listAccessible(userId: string): Promise<ExerciseDTO[]>;
  accessibleIds(userId: string, ids: string[]): Promise<Set<string>>;
  create(userId: string, d: NewExercise): Promise<ExerciseDTO>;
  deleteOwned(userId: string, id: string): Promise<void>;
  globalIdsByName(names: string[]): Promise<Map<string, string>>;
  seedGlobal(list: NewExercise[]): Promise<number>;
}

type Row = { id: string; name: string; primaryMuscle: string; secondaryMuscles: string; equipment: string; instructions: string | null; userId: string | null };
const toDTO = (r: Row): ExerciseDTO => ({
  id: r.id, name: r.name, primaryMuscle: r.primaryMuscle, secondaryMuscles: splitCsv(r.secondaryMuscles),
  equipment: r.equipment, instructions: r.instructions, isCustom: r.userId !== null,
});

const select = { id: true, name: true, primaryMuscle: true, secondaryMuscles: true, equipment: true, instructions: true, userId: true } as const;

export class PrismaExerciseRepository implements IExerciseRepository {
  private listGlobalCached: () => Promise<ExerciseDTO[]>;

  constructor(private db: PrismaClient) {
    // Global built-in exercises (userId = null) are shared, read-only, and safe to cache across users.
    this.listGlobalCached = unstable_cache(
      async () => {
        const rows = await this.db.exercise.findMany({ where: { userId: null }, select, orderBy: { name: "asc" } });
        return rows.map(toDTO);
      },
      ["global-exercises"],
      { tags: ["global-exercises"], revalidate: 3600 },
    );
  }

  async listAccessible(userId: string) {
    const [globalList, customRows] = await Promise.all([
      this.listGlobalCached(),
      this.db.exercise.findMany({ where: { userId }, select, orderBy: { name: "asc" } }),
    ]);
    const customList = customRows.map(toDTO);
    if (customList.length === 0) return globalList;
    return [...globalList, ...customList].sort((a, b) => a.name.localeCompare(b.name));
  }
  async accessibleIds(userId: string, ids: string[]) {
    const rows = await this.db.exercise.findMany({ where: { id: { in: ids }, OR: [{ userId: null }, { userId }] }, select: { id: true } });
    return new Set(rows.map((r) => r.id));
  }
  async create(userId: string, d: NewExercise) {
    const dupe = await this.db.exercise.findFirst({ where: { name: d.name, OR: [{ userId: null }, { userId }] } });
    if (dupe) throw new AppError("An exercise with this name already exists", "CONFLICT");
    try {
      return toDTO(await this.db.exercise.create({
        data: { userId, name: d.name, primaryMuscle: d.primaryMuscle, secondaryMuscles: joinCsv(d.secondaryMuscles), equipment: d.equipment, instructions: d.instructions || null },
      }));
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError("An exercise with this name already exists", "CONFLICT");
      }
      throw e;
    }
  }
  async deleteOwned(userId: string, id: string) {
    await this.db.$transaction(async (tx) => {
      const ex = await tx.exercise.findFirst({ where: { id, userId }, select: { id: true } });
      if (!ex) throw new AppError("Exercise not found", "NOT_FOUND");
      const [workoutUses, routineUses] = await Promise.all([
        tx.workoutExercise.count({ where: { exerciseId: id } }),
        tx.routineDayExercise.count({ where: { exerciseId: id } }),
      ]);
      if (workoutUses + routineUses > 0) throw new AppError("This exercise is used in a workout or routine, so it can't be deleted", "CONFLICT");
      if ((await tx.exercise.deleteMany({ where: { id, userId } })).count === 0) {
        throw new AppError("Exercise not found", "NOT_FOUND");
      }
    });
  }
  async globalIdsByName(names: string[]) {
    const rows = await this.db.exercise.findMany({ where: { userId: null, name: { in: names } }, select: { id: true, name: true } });
    return new Map(rows.map((r) => [r.name, r.id]));
  }
  async seedGlobal(list: NewExercise[]) {
    const have = new Set((await this.db.exercise.findMany({ where: { userId: null }, select: { name: true } })).map((r) => r.name));
    let n = 0;
    for (const d of list.filter((x) => !have.has(x.name))) {
      await this.db.exercise.create({ data: { userId: null, name: d.name, primaryMuscle: d.primaryMuscle, secondaryMuscles: joinCsv(d.secondaryMuscles), equipment: d.equipment, instructions: d.instructions || null } });
      n++;
    }
    return n;
  }
}
