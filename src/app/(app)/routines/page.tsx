import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { exercises, routines } from "@/server/container";
import { RoutineEditor } from "@/components/forms/RoutineEditor";
import { draftFromRoutine, emptyDraft } from "@/lib/routine-draft";
import { PlansView } from "@/components/routines/PlansView";
import { EmptyState, PageHeader } from "@/components/ui/primitives";

export const metadata = { title: "Plans" };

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
        <PageHeader title={r ? `Edit ${r.name}` : "Customize Your Own Plan"} action={<Link href="/routines" className="btn btn-ghost">Cancel</Link>} />
        <RoutineEditor key={r?.id ?? "new"} exercises={options} initial={initial} unit={user.weightUnit} />
      </>
    );
  }

  return (
    <div>
      <div className="mb-[18px] flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="il-page-title">Workout Plans</h1>
          <p className="il-page-subtitle">
            Manage your current plan or explore other workout splits.
          </p>
        </div>
        <Link href="/routines?new=1" className="btn btn-primary">
          <Plus className="h-4 w-4" aria-hidden /> Customize Your Own Plan
        </Link>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="No workout plans yet"
          body="Create a custom plan to structure your training week."
          href="/routines?new=1"
          cta="Customize Your Own Plan"
        />
      ) : (
        <PlansView plans={list} />
      )}
    </div>
  );
}
