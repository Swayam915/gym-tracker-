import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { exercises, routines } from "@/server/container";
import { activateRoutine, deleteRoutine } from "@/server/actions/routine.actions";
import { ActionForm } from "@/components/forms/ActionForm";
import { RoutineEditor, draftFromRoutine, emptyDraft } from "@/components/forms/RoutineEditor";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { ROUTINE_TYPES, ROUTINE_TYPE_LABEL, type RoutineType } from "@/lib/constants";

export const metadata = { title: "Routines" };

export default async function RoutinesPage({ searchParams }: { searchParams: Promise<{ edit?: string; new?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const [list, lib] = await Promise.all([routines.list(user.id), exercises.list(user.id)]);
  const options = lib.map((e) => ({ id: e.id, name: e.name, primaryMuscle: e.primaryMuscle, equipment: e.equipment }));

  if (params.edit || params.new) {
    const r = params.edit ? list.find((x) => x.id === params.edit) : undefined;
    const initial = r ? draftFromRoutine(r) : emptyDraft();
    return (
      <>
        <PageHeader title={r ? `Edit ${r.name}` : "New routine"} action={<Link href="/routines" className="btn btn-ghost">Cancel</Link>} />
        <RoutineEditor key={r?.id ?? "new"} exercises={options} initial={initial} unit={user.weightUnit} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Routines" subtitle="Your active routine powers “start from routine” when logging."
        action={<Link href="/routines?new=1" className="btn btn-primary"><Plus className="h-4 w-4" aria-hidden /> New routine</Link>} />
      {list.length === 0 ? <EmptyState title="No routines yet" body="Create a custom routine to plan your training week." href="/routines?new=1" cta="Create routine" /> : (
        <ul className="space-y-4">
          {list.map((r) => (
            <li key={r.id} className={`card ${r.isActive ? "!border-brass-400/50" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{r.name} {r.isActive && <span className="ml-2 rounded-full bg-brass-400/15 px-2 py-0.5 align-middle text-xs text-brass-300">Active</span>}</h2>
                  <p className="muted">{ROUTINE_TYPE_LABEL[(ROUTINE_TYPES.includes(r.type as RoutineType) ? r.type : "CUSTOM") as RoutineType]} · {r.days.length} days</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!r.isActive && <ActionForm action={activateRoutine} submitLabel="Set active" submitClassName="btn btn-ghost btn-sm"><input type="hidden" name="id" value={r.id} /></ActionForm>}
                  <Link href={`/routines?edit=${r.id}`} className="btn btn-ghost btn-sm">Edit</Link>
                  <ActionForm action={deleteRoutine} submitLabel="Delete" submitClassName="btn btn-danger btn-sm" confirmMessage={`Delete “${r.name}”?`}><input type="hidden" name="id" value={r.id} /></ActionForm>
                </div>
              </div>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {r.days.map((d) => (
                  <li key={d.id} className="rounded-xl border border-white/10 p-3">
                    <div className="flex items-center justify-between"><p className="font-medium">{d.name}</p><Link href={`/workouts/new?day=${d.id}`} className="btn btn-primary btn-sm">Start</Link></div>
                    <p className="muted mt-1">{d.muscleGroups.split(",").filter(Boolean).join(", ") || "No muscle groups"}</p>
                    <ul className="mt-2 space-y-0.5 text-sm text-zinc-400">
                      {d.exercises.map((e) => <li key={e.id}>{e.exercise.name} <span className="text-zinc-500">{e.targetSets}×{e.targetReps}{e.targetWeight ? ` @ ${e.targetWeight}` : ""}</span></li>)}
                    </ul>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
