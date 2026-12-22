import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCHours(8, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

type SetSpec = { weight: number; reps: number; rpe?: number; notes?: string };
type ExSpec = { name: string; sets: SetSpec[] };
type WorkoutSpec = {
  daysBack: number;
  name: string;
  muscleGroups: string;
  durationMin: number;
  notes?: string;
  exercises: ExSpec[];
};

async function main() {
  const emailArg = process.argv[2];
  const user = emailArg
    ? await prisma.user.findUnique({ where: { email: emailArg } })
    : await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });

  if (!user) {
    console.log("No user found to seed demo data.");
    return;
  }

  const existingWorkouts = await prisma.workout.count({ where: { userId: user.id } });
  const existingWeights = await prisma.bodyWeightEntry.count({ where: { userId: user.id } });

  const allExercises = await prisma.exercise.findMany({
    where: { OR: [{ userId: null }, { userId: user.id }] },
    select: { id: true, name: true },
  });
  const exByName = new Map(allExercises.map((e) => [e.name, e.id]));

  if (existingWorkouts === 0) {
    const plan: WorkoutSpec[] = [
      {
        daysBack: 27,
        name: "Push Day",
        muscleGroups: "Chest,Shoulders,Triceps",
        durationMin: 55,
        exercises: [
          { name: "Barbell Bench Press", sets: [{ weight: 75, reps: 8, rpe: 7.5 }, { weight: 75, reps: 8, rpe: 8 }, { weight: 75, reps: 7, rpe: 8.5 }] },
          { name: "Overhead Press", sets: [{ weight: 45, reps: 8 }, { weight: 45, reps: 8 }, { weight: 45, reps: 7 }] },
          { name: "Incline Dumbbell Press", sets: [{ weight: 25, reps: 10 }, { weight: 25, reps: 10 }] },
          { name: "Triceps Pushdown", sets: [{ weight: 25, reps: 12 }, { weight: 25, reps: 12 }] },
        ],
      },
      {
        daysBack: 25,
        name: "Pull Day",
        muscleGroups: "Back,Biceps,Shoulders",
        durationMin: 58,
        exercises: [
          { name: "Deadlift", sets: [{ weight: 130, reps: 5, rpe: 8 }, { weight: 130, reps: 5, rpe: 8.5 }] },
          { name: "Barbell Row", sets: [{ weight: 65, reps: 8 }, { weight: 65, reps: 8 }, { weight: 65, reps: 8 }] },
          { name: "Lat Pulldown", sets: [{ weight: 55, reps: 10 }, { weight: 55, reps: 10 }] },
          { name: "Barbell Curl", sets: [{ weight: 30, reps: 10 }, { weight: 30, reps: 10 }] },
        ],
      },
      {
        daysBack: 23,
        name: "Leg Day",
        muscleGroups: "Quads,Hamstrings,Calves",
        durationMin: 62,
        exercises: [
          { name: "Back Squat", sets: [{ weight: 105, reps: 6, rpe: 7.5 }, { weight: 105, reps: 6, rpe: 8 }, { weight: 105, reps: 6, rpe: 8.5 }] },
          { name: "Romanian Deadlift", sets: [{ weight: 90, reps: 8 }, { weight: 90, reps: 8 }] },
          { name: "Leg Press", sets: [{ weight: 160, reps: 12 }, { weight: 160, reps: 12 }] },
          { name: "Standing Calf Raise", sets: [{ weight: 70, reps: 15 }, { weight: 70, reps: 15 }] },
        ],
      },
      {
        daysBack: 19,
        name: "Push Day",
        muscleGroups: "Chest,Shoulders,Triceps",
        durationMin: 54,
        exercises: [
          { name: "Barbell Bench Press", sets: [{ weight: 77.5, reps: 8 }, { weight: 77.5, reps: 8 }, { weight: 77.5, reps: 8 }] },
          { name: "Overhead Press", sets: [{ weight: 47.5, reps: 8 }, { weight: 47.5, reps: 7 }] },
          { name: "Lateral Raise", sets: [{ weight: 10, reps: 14 }, { weight: 10, reps: 14 }, { weight: 10, reps: 12 }] },
        ],
      },
      {
        daysBack: 17,
        name: "Pull Day",
        muscleGroups: "Back,Biceps,Shoulders",
        durationMin: 56,
        exercises: [
          { name: "Deadlift", sets: [{ weight: 135, reps: 5 }, { weight: 135, reps: 5 }] },
          { name: "Lat Pulldown", sets: [{ weight: 60, reps: 10 }, { weight: 60, reps: 10 }, { weight: 60, reps: 9 }] },
          { name: "Face Pull", sets: [{ weight: 20, reps: 15 }, { weight: 20, reps: 15 }] },
          { name: "Barbell Curl", sets: [{ weight: 32.5, reps: 10 }, { weight: 32.5, reps: 9 }] },
        ],
      },
      {
        daysBack: 15,
        name: "Leg Day",
        muscleGroups: "Quads,Hamstrings,Calves",
        durationMin: 60,
        exercises: [
          { name: "Back Squat", sets: [{ weight: 110, reps: 6 }, { weight: 110, reps: 6 }, { weight: 110, reps: 5 }] },
          { name: "Romanian Deadlift", sets: [{ weight: 95, reps: 8 }, { weight: 95, reps: 8 }] },
          { name: "Leg Curl", sets: [{ weight: 45, reps: 12 }, { weight: 45, reps: 12 }] },
        ],
      },
      {
        daysBack: 11,
        name: "Push Day",
        muscleGroups: "Chest,Shoulders,Triceps",
        durationMin: 57,
        exercises: [
          { name: "Barbell Bench Press", sets: [{ weight: 80, reps: 7 }, { weight: 80, reps: 7 }, { weight: 80, reps: 6 }] },
          { name: "Incline Dumbbell Press", sets: [{ weight: 27.5, reps: 10 }, { weight: 27.5, reps: 10 }, { weight: 27.5, reps: 9 }] },
          { name: "Triceps Pushdown", sets: [{ weight: 27.5, reps: 12 }, { weight: 27.5, reps: 12 }] },
        ],
      },
      {
        daysBack: 9,
        name: "Pull Day",
        muscleGroups: "Back,Biceps",
        durationMin: 53,
        exercises: [
          { name: "Deadlift", sets: [{ weight: 142.5, reps: 4 }, { weight: 142.5, reps: 4 }] },
          { name: "Barbell Row", sets: [{ weight: 70, reps: 8 }, { weight: 70, reps: 8 }, { weight: 70, reps: 8 }] },
          { name: "Barbell Curl", sets: [{ weight: 35, reps: 10 }, { weight: 35, reps: 8 }] },
        ],
      },
      {
        daysBack: 7,
        name: "Leg Day",
        muscleGroups: "Quads,Hamstrings,Calves",
        durationMin: 63,
        exercises: [
          { name: "Back Squat", sets: [{ weight: 115, reps: 5 }, { weight: 115, reps: 5 }, { weight: 115, reps: 5 }] },
          { name: "Romanian Deadlift", sets: [{ weight: 100, reps: 8 }, { weight: 100, reps: 8 }] },
          { name: "Standing Calf Raise", sets: [{ weight: 75, reps: 15 }, { weight: 75, reps: 15 }] },
        ],
      },
      {
        daysBack: 3,
        name: "Push Day",
        muscleGroups: "Chest,Shoulders,Triceps",
        durationMin: 58,
        notes: "Strong lockout on top set",
        exercises: [
          { name: "Barbell Bench Press", sets: [{ weight: 82.5, reps: 6 }, { weight: 85, reps: 6, rpe: 9, notes: "New PR" }, { weight: 80, reps: 8 }] },
          { name: "Overhead Press", sets: [{ weight: 50, reps: 8 }, { weight: 50, reps: 8 }] },
          { name: "Incline Dumbbell Press", sets: [{ weight: 30, reps: 10 }, { weight: 30, reps: 9 }] },
          { name: "Lateral Raise", sets: [{ weight: 12, reps: 12 }, { weight: 12, reps: 12 }] },
        ],
      },
      {
        daysBack: 2,
        name: "Pull Day",
        muscleGroups: "Back,Biceps,Shoulders",
        durationMin: 55,
        notes: "Clean bar speed on deadlifts",
        exercises: [
          { name: "Deadlift", sets: [{ weight: 150, reps: 3, rpe: 9, notes: "New PR" }, { weight: 140, reps: 5 }] },
          { name: "Barbell Row", sets: [{ weight: 75, reps: 8 }, { weight: 75, reps: 8 }, { weight: 75, reps: 8 }] },
          { name: "Lat Pulldown", sets: [{ weight: 65, reps: 10 }, { weight: 65, reps: 10 }] },
          { name: "Barbell Curl", sets: [{ weight: 35, reps: 10 }, { weight: 35, reps: 10 }] },
        ],
      },
      {
        daysBack: 0,
        name: "Leg Day",
        muscleGroups: "Quads,Hamstrings,Calves",
        durationMin: 64,
        notes: "Deep reps, felt solid",
        exercises: [
          { name: "Back Squat", sets: [{ weight: 120, reps: 5, rpe: 8.5, notes: "New PR" }, { weight: 120, reps: 5 }, { weight: 110, reps: 8 }] },
          { name: "Romanian Deadlift", sets: [{ weight: 100, reps: 8 }, { weight: 100, reps: 8 }] },
          { name: "Leg Press", sets: [{ weight: 180, reps: 10 }, { weight: 180, reps: 10 }] },
          { name: "Standing Calf Raise", sets: [{ weight: 80, reps: 15 }, { weight: 80, reps: 15 }] },
        ],
      },
    ];

    for (const w of plan) {
      const validExercises = w.exercises
        .map((ex) => ({ ex, id: exByName.get(ex.name) }))
        .filter((item): item is { ex: ExSpec; id: string } => Boolean(item.id));

      await prisma.workout.create({
        data: {
          userId: user.id,
          name: w.name,
          date: daysAgo(w.daysBack),
          muscleGroups: w.muscleGroups,
          durationMin: w.durationMin,
          notes: w.notes ?? null,
          exercises: {
            create: validExercises.map(({ ex, id }, idx) => ({
              exerciseId: id,
              position: idx + 1,
              sets: {
                create: ex.sets.map((s, sIdx) => ({
                  setNumber: sIdx + 1,
                  weight: s.weight,
                  reps: s.reps,
                  rpe: s.rpe ?? null,
                  notes: s.notes ?? null,
                })),
              },
            })),
          },
        },
      });
    }
    console.log(`Seeded ${plan.length} sample workouts for ${user.email}.`);
  } else {
    console.log(`Skipped workouts (already ${existingWorkouts} present).`);
  }

  if (existingWeights === 0) {
    const weights = [
      { daysBack: 28, weight: 75.8, note: "Starting weight" },
      { daysBack: 24, weight: 75.5, note: "Morning fasted" },
      { daysBack: 20, weight: 75.2, note: "" },
      { daysBack: 16, weight: 75.0, note: "Steady pace" },
      { daysBack: 12, weight: 74.8, note: "Morning" },
      { daysBack: 8, weight: 74.6, note: "" },
      { daysBack: 4, weight: 74.4, note: "Fasted" },
      { daysBack: 1, weight: 74.2, note: "On track" },
    ];
    await prisma.bodyWeightEntry.createMany({
      data: weights.map((w) => ({
        userId: user.id,
        date: daysAgo(w.daysBack),
        weight: w.weight,
        note: w.note || null,
      })),
    });
    console.log(`Seeded ${weights.length} body-weight entries for ${user.email}.`);
  } else {
    console.log(`Skipped body-weight entries (already ${existingWeights} present).`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
