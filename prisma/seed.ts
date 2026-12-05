import { exercises } from "../src/server/container";

exercises.ensureStarterExercises().then((n) => {
  console.log(`Seeded ${n} new starter exercises.`);
  process.exit(0);
});
