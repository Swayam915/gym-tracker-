import { Plus, Search } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { exercises } from "@/server/container";
import { createExercise, deleteExercise } from "@/server/actions/exercise.actions";
import { ActionForm, Field } from "@/components/forms/ActionForm";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { EQUIPMENT, MUSCLE_GROUPS } from "@/lib/constants";

export const metadata = { title: "Exercises" };

export default async function ExercisesPage({ searchParams }: { searchParams: Promise<{ q?: string; muscle?: string; equipment?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const list = await exercises.list(user.id, params);
  return (
    <>
      <PageHeader title="Exercise library" subtitle={`${list.length} exercises`} />
      <form role="search" className="card mb-5 grid gap-3 sm:grid-cols-[1fr_165px_165px_auto]">
        <div><label htmlFor="q" className="label">Search</label><input id="q" name="q" defaultValue={params.q} placeholder="Bench, squat…" className="input" /></div>
        <div><label htmlFor="muscle" className="label">Muscle</label><SelectDropdown id="muscle" name="muscle" defaultValue={params.muscle ?? ""} options={[{ value: "", label: "All" }, ...MUSCLE_GROUPS.map((m) => ({ value: m, label: m }))]} /></div>
        <div><label htmlFor="equipment" className="label">Equipment</label><SelectDropdown id="equipment" name="equipment" defaultValue={params.equipment ?? ""} options={[{ value: "", label: "All" }, ...EQUIPMENT.map((m) => ({ value: m, label: m }))]} /></div>
        <button className="btn btn-ghost self-end"><Search className="h-4 w-4" aria-hidden /> Filter</button>
      </form>

      <details className="card mb-5">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
          <Plus className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
          <span>Add a custom exercise</span>
        </summary>
        <ActionForm action={createExercise} submitLabel="Add exercise" resetOnSuccess className="mt-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Name" htmlFor="cname"><input id="cname" name="name" required maxLength={80} className="input" /></Field>
            <Field label="Primary muscle" htmlFor="cprimary"><SelectDropdown id="cprimary" name="primaryMuscle" options={[...MUSCLE_GROUPS]} /></Field>
            <Field label="Equipment" htmlFor="cequip"><SelectDropdown id="cequip" name="equipment" options={[...EQUIPMENT]} /></Field>
          </div>
          <fieldset className="mt-4"><legend className="label">Secondary muscles</legend>
            <div className="flex flex-wrap gap-2">{MUSCLE_GROUPS.map((m) => <label key={m} className="chip cursor-pointer has-[:checked]:chip-on"><input type="checkbox" name="secondaryMuscles" value={m} className="sr-only" />{m}</label>)}</div></fieldset>
          <div className="mt-4"><Field label="Instructions or notes (optional)" htmlFor="cins"><textarea id="cins" name="instructions" rows={2} maxLength={1000} className="input py-2" /></Field></div>
        </ActionForm>
      </details>

      {list.length === 0 ? <EmptyState title="No exercises match" body="Try a different search or clear the filters." href="/exercises" cta="Clear filters" /> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((e) => (
            <li key={e.id} className="card !p-4">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-semibold">{e.name} {e.isCustom && <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-xs font-normal text-zinc-300">Custom</span>}</p>
                  <p className="muted">{e.primaryMuscle}{e.secondaryMuscles.length ? ` + ${e.secondaryMuscles.join(", ")}` : ""} · {e.equipment}</p></div>
                {e.isCustom && <ActionForm action={deleteExercise} submitLabel="Delete" submitClassName="btn btn-danger btn-sm" confirmMessage={`Delete ${e.name}?`}><input type="hidden" name="id" value={e.id} /></ActionForm>}
              </div>
              {e.instructions && <p className="mt-2 text-sm text-zinc-400">{e.instructions}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
