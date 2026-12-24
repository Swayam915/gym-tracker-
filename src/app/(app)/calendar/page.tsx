import { requireUser } from "@/lib/auth/session";
import { dayStr, todayStr } from "@/lib/dates";
import { buildWeeklySchedule } from "@/lib/routine-schedule";
import { routines, workouts } from "@/server/container";
import { CalendarView, type CalendarWorkoutItem } from "@/components/calendar/CalendarView";

export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const user = await requireUser();
  const [rawWorkouts, activeRoutine] = await Promise.all([
    workouts.history(user.id),
    routines.active(user.id),
  ]);

  const items: CalendarWorkoutItem[] = rawWorkouts.map((w) => ({
    id: w.id,
    date: dayStr(w.date),
    name: w.name || "",
    durationMin: w.durationMin,
    muscleGroups: w.muscleGroups,
    exercises: w.exercises.map((e) => ({
      name: e.exercise.name,
      primaryMuscle: e.exercise.primaryMuscle,
      sets: e.sets.map((s) => ({ weight: s.weight, reps: s.reps })),
    })),
  }));

  const schedule = activeRoutine ? buildWeeklySchedule(activeRoutine) : [];
  const restWeekdays = activeRoutine
    ? schedule.filter((d) => d.rest).map((d) => d.dayIndex)
    : [3, 6];

  return (
    <div>
      <div className="il-page-header">
        <div>
          <h1 className="il-page-title">Calendar</h1>
          <p className="il-page-subtitle">
            Color-coded exercise logs, rest days, and monthly consistency.
          </p>
        </div>
      </div>

      <CalendarView
        workouts={items}
        restWeekdays={restWeekdays}
        todayIso={todayStr()}
        unit={user.weightUnit}
      />
    </div>
  );
}
