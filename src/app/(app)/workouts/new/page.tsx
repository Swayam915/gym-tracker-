import { requireUser } from "@/lib/auth/session";
import { loadFormOptions } from "@/server/view-models";
import { WorkoutForm } from "@/components/forms/WorkoutForm";
import { PageHeader } from "@/components/ui/primitives";

export const metadata = { title: "Log workout" };

export default async function NewWorkout({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const user = await requireUser();
  const { options, days } = await loadFormOptions(user.id);
  const params = await searchParams;
  const dayId = params.day ?? undefined;
  return (
    <>
      <PageHeader title="Log workout" />
      <WorkoutForm exercises={options} days={days} initialDayId={dayId} unit={user.weightUnit} />
    </>
  );
}
