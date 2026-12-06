import type { Prisma, PrismaClient } from "@prisma/client";
import type { WorkoutInput } from "@/lib/validation/schemas";
import { joinCsv } from "@/lib/constants";
import { toDay } from "@/lib/dates";

const include = {
  exercises: {
    orderBy: { position: "asc" },
    include: {
      exercise: { select: { id: true, name: true, primaryMuscle: true } },
      sets: { orderBy: { setNumber: "asc" } },
    },
  },
} satisfies Prisma.WorkoutInclude;
export type WorkoutWithDetails = Prisma.WorkoutGetPayload<{ include: typeof include }>;

const analyticsSelect = {
  id: true,
  date: true,
  name: true,
  muscleGroups: true,
  durationMin: true,
  exercises: {
    orderBy: { position: "asc" as const },
    select: {
      exerciseId: true,
      exercise: { select: { name: true, primaryMuscle: true } },
      sets: { orderBy: { setNumber: "asc" as const }, select: { weight: true, reps: true } },
    },
  },
} satisfies Prisma.WorkoutSelect;
export type WorkoutAnalyticsRow = Prisma.WorkoutGetPayload<{ select: typeof analyticsSelect }>;

const prSelect = {
  date: true,
  exercises: {
    select: {
      exerciseId: true,
      exercise: { select: { name: true } },
      sets: { select: { weight: true, reps: true } },
    },
  },
} satisfies Prisma.WorkoutSelect;
export type WorkoutPrRow = Prisma.WorkoutGetPayload<{ select: typeof prSelect }>;

export interface IWorkoutRepository {
  list(userId: string, opts: { take: number; skip: number }): Promise<WorkoutWithDetails[]>;
  count(userId: string): Promise<number>;
  listAll(userId: string): Promise<WorkoutWithDetails[]>;
  listAnalytics(userId: string, range?: { from?: Date; to?: Date }): Promise<WorkoutAnalyticsRow[]>;
  listDates(userId: string): Promise<{ date: Date }[]>;
  listPersonalRecords(userId: string): Promise<WorkoutPrRow[]>;
  dayOwned(userId: string, dayId: string): Promise<boolean>;
  get(userId: string, id: string): Promise<WorkoutWithDetails | null>;
  create(userId: string, d: WorkoutInput): Promise<WorkoutWithDetails>;
  update(userId: string, id: string, d: WorkoutInput): Promise<WorkoutWithDetails | null>;
  delete(userId: string, id: string): Promise<boolean>;
}

const data = (d: WorkoutInput) => ({
  date: toDay(d.date), name: d.name || null, muscleGroups: joinCsv(d.muscleGroups), durationMin: d.durationMin ?? null,
  notes: d.notes || null, sourceDayId: d.sourceDayId ?? null,
  exercises: {
    create: d.exercises.map((e, i) => ({
      exerciseId: e.exerciseId, position: i, notes: e.notes || null,
      sets: { create: e.sets.map((s, j) => ({ setNumber: j + 1, weight: s.weight, reps: s.reps, rpe: s.rpe ?? null, notes: s.notes || null })) },
    })),
  },
});

export class PrismaWorkoutRepository implements IWorkoutRepository {
  constructor(private db: PrismaClient) {}
  list(userId: string, { take, skip }: { take: number; skip: number }) {
    return this.db.workout.findMany({ relationLoadStrategy: "join", where: { userId }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take, skip, include });
  }
  count(userId: string) { return this.db.workout.count({ where: { userId } }); }
  listAll(userId: string) { return this.db.workout.findMany({ relationLoadStrategy: "join", where: { userId }, orderBy: { date: "asc" }, include }); }
  listAnalytics(userId: string, range?: { from?: Date; to?: Date }) {
    return this.db.workout.findMany({
      relationLoadStrategy: "join",
      where: {
        userId,
        ...(range?.from || range?.to
          ? { date: { ...(range.from ? { gte: range.from } : {}), ...(range.to ? { lte: range.to } : {}) } }
          : {}),
      },
      orderBy: { date: "asc" },
      select: analyticsSelect,
    });
  }
  listDates(userId: string) {
    return this.db.workout.findMany({ where: { userId }, orderBy: { date: "asc" }, select: { date: true } });
  }
  listPersonalRecords(userId: string) {
    return this.db.workout.findMany({ relationLoadStrategy: "join", where: { userId }, orderBy: { date: "asc" }, select: prSelect });
  }
  async dayOwned(userId: string, dayId: string) {
    const day = await this.db.routineDay.findFirst({ where: { id: dayId, routine: { userId } }, select: { id: true } });
    return Boolean(day);
  }
  get(userId: string, id: string) { return this.db.workout.findFirst({ relationLoadStrategy: "join", where: { id, userId }, include }); }
  create(userId: string, d: WorkoutInput) { return this.db.workout.create({ data: { ...data(d), userId }, include }); }
  update(userId: string, id: string, d: WorkoutInput) {
    return this.db.$transaction(async (tx) => {
      if (!(await tx.workout.findFirst({ where: { id, userId }, select: { id: true } }))) return null;
      await tx.workoutExercise.deleteMany({ where: { workoutId: id } }); // sets cascade
      return tx.workout.update({ where: { id }, data: data(d), include });
    });
  }
  async delete(userId: string, id: string) { return (await this.db.workout.deleteMany({ where: { id, userId } })).count > 0; }
}
