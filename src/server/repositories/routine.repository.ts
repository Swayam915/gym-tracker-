import type { Prisma, PrismaClient } from "@prisma/client";
import type { RoutineInput } from "@/lib/validation/schemas";
import { joinCsv } from "@/lib/constants";

const include = {
  days: {
    orderBy: { position: "asc" },
    include: { exercises: { orderBy: { position: "asc" }, include: { exercise: { select: { id: true, name: true, primaryMuscle: true } } } } },
  },
} satisfies Prisma.RoutineInclude;
type RoutineWithDays = Prisma.RoutineGetPayload<{ include: typeof include }>;

export interface IRoutineRepository {
  list(userId: string): Promise<RoutineWithDays[]>;
  get(userId: string, id: string): Promise<RoutineWithDays | null>;
  getActive(userId: string): Promise<RoutineWithDays | null>;
  create(userId: string, d: RoutineInput, isActive: boolean): Promise<RoutineWithDays>;
  createBatch(userId: string, routines: RoutineInput[]): Promise<void>;
  update(userId: string, id: string, d: RoutineInput): Promise<RoutineWithDays | null>;
  delete(userId: string, id: string): Promise<boolean>;
  setActive(userId: string, id: string): Promise<boolean>;
}

const data = (d: RoutineInput) => ({
  name: d.name, type: d.type,
  days: {
    create: d.days.map((day, i) => ({
      name: day.name, muscleGroups: joinCsv(day.muscleGroups), position: i,
      exercises: { create: day.exercises.map((e, j) => ({ exerciseId: e.exerciseId, position: j, targetSets: e.targetSets, targetReps: e.targetReps, targetWeight: e.targetWeight ?? null })) },
    })),
  },
});

export class PrismaRoutineRepository implements IRoutineRepository {
  constructor(private db: PrismaClient) {}
  list(userId: string) { return this.db.routine.findMany({ relationLoadStrategy: "join", where: { userId }, orderBy: [{ isActive: "desc" }, { createdAt: "asc" }], include }); }
  get(userId: string, id: string) { return this.db.routine.findFirst({ relationLoadStrategy: "join", where: { id, userId }, include }); }
  getActive(userId: string) { return this.db.routine.findFirst({ relationLoadStrategy: "join", where: { userId, isActive: true }, include }); }
  create(userId: string, d: RoutineInput, isActive: boolean) {
    return this.db.$transaction(async (tx) => {
      if (isActive) await tx.routine.updateMany({ where: { userId }, data: { isActive: false } });
      return tx.routine.create({ data: { ...data(d), userId, isActive }, include });
    });
  }
  update(userId: string, id: string, d: RoutineInput) {
    return this.db.$transaction(async (tx) => {
      if (!(await tx.routine.findFirst({ where: { id, userId }, select: { id: true } }))) return null;
      await tx.routineDay.deleteMany({ where: { routineId: id, routine: { userId } } });
      return tx.routine.update({ where: { id, userId }, data: data(d), include });
    });
  }
  async delete(userId: string, id: string) { return (await this.db.routine.deleteMany({ where: { id, userId } })).count > 0; }
  setActive(userId: string, id: string) {
    return this.db.$transaction(async (tx) => {
      if (!(await tx.routine.findFirst({ where: { id, userId }, select: { id: true } }))) return false;
      await tx.routine.updateMany({ where: { userId }, data: { isActive: false } });
      return (await tx.routine.updateMany({ where: { id, userId }, data: { isActive: true } })).count > 0;
    });
  }
  
  // Batch create multiple routines at once - much faster than individual creates
  async createBatch(userId: string, routines: RoutineInput[]): Promise<void> {
    if (routines.length === 0) return;
    
    await this.db.$transaction(async (tx) => {
      // Create all routines with nested days and exercises in one transaction
      for (const [i, routine] of routines.entries()) {
        await tx.routine.create({
          data: {
            ...data(routine),
            userId,
            isActive: i === 0, // First routine is active
          },
        });
      }
    });
  }
}
