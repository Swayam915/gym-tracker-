import { requireUser } from "@/lib/auth/session";
import { todayStr } from "@/lib/dates";
import { isValidIsoDate } from "@/lib/validation/schemas";
import { getTodayScheduleDay } from "@/lib/routine-schedule";
import { routines } from "@/server/container";
import { loadFormOptions } from "@/server/view-models";
import { WorkoutForm } from "@/components/forms/WorkoutForm";

export const metadata = { title: "Log workout" };

export default async function NewWorkout({ searchParams }: { searchParams: Promise<{ day?: string; date?: string }> }) {
  const user = await requireUser();
  const [{ options, days }, activeRoutine, params] = await Promise.all([
    loadFormOptions(user.id),
    routines.active(user.id),
    searchParams,
  ]);

  const todayPlanDay = getTodayScheduleDay(activeRoutine, todayStr());
  const initialDate = params.date && isValidIsoDate(params.date) ? params.date : undefined;
  const initialDayId = params.day ?? (!todayPlanDay?.rest ? todayPlanDay?.dayId ?? undefined : undefined);

  return (
    <WorkoutForm
      exercises={options}
      days={days}
      initialDate={initialDate}
      initialDayId={initialDayId}
      activePlanName={activeRoutine?.name ?? null}
      todayPlanDay={todayPlanDay}
      unit={user.weightUnit}
    />
  );
}
