// Composition root: the only place concrete implementations are wired to the services that use them.
import { db } from "./db";
import { PrismaUserRepository } from "./repositories/user.repository";
import { PrismaExerciseRepository } from "./repositories/exercise.repository";
import { PrismaWorkoutRepository } from "./repositories/workout.repository";
import { PrismaWeightRepository } from "./repositories/weight.repository";
import { PrismaRoutineRepository } from "./repositories/routine.repository";
import { UserService } from "./services/user.service";
import { ExerciseService } from "./services/exercise.service";
import { WorkoutService } from "./services/workout.service";
import { WeightService } from "./services/weight.service";
import { RoutineService } from "./services/routine.service";
import { AnalyticsService } from "./services/analytics.service";

const workoutRepo = new PrismaWorkoutRepository(db);
const weightRepo = new PrismaWeightRepository(db);
const userRepo = new PrismaUserRepository(db);
const exerciseRepo = new PrismaExerciseRepository(db);
const routineRepo = new PrismaRoutineRepository(db);

export const exercises = new ExerciseService(exerciseRepo);
export const routines = new RoutineService(routineRepo, exercises);
export const users = new UserService(userRepo, async (id) => {
  if (process.env.SKIP_STARTER_ROUTINES === "true") return;
  await routines.createStarters(id);
});
export const workouts = new WorkoutService(workoutRepo, exercises);
export const weights = new WeightService(weightRepo);
export const analytics = new AnalyticsService(workoutRepo, weightRepo);
