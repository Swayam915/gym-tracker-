import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { workouts } from "@/server/container";
import { loadFormOptions } from "@/server/view-models";
import { WorkoutForm, type WorkoutDraft } from "@/components/forms/WorkoutForm";
import { PageHeader } from "@/components/ui/primitives";
import { dayStr } from "@/lib/dates";
import { splitCsv } from "@/lib/constants";

export const metadata = { title: "Edit workout" };

export default async function EditWorkout({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const w = await workouts.get(user.id, id); // scoped by user id: other users' ids 404
  if (!w) notFound();
  const { options, days } = await loadFormOptions(user.id);
  const initial: WorkoutDraft = {
    id: w.id, date: dayStr(w.date), name: w.name ?? "", muscleGroups: splitCsv(w.muscleGroups), durationMin: w.durationMin ? String(w.durationMin) : "", notes: w.notes ?? "",
    exercises: w.exercises.map((e) => ({
      key: e.id, exerciseId: e.exerciseId, name: e.exercise.name, notes: e.notes ?? "",
      sets: e.sets.map((s) => ({ key: s.id, weight: String(s.weight), reps: String(s.reps), rpe: s.rpe != null ? String(s.rpe) : "", notes: s.notes ?? "" })),
    })),
  };
  return (
    <>
      <PageHeader title="Edit workout" />
      <WorkoutForm exercises={options} days={days} initial={initial} unit={user.weightUnit} />
    </>
  );
}
