import { requireUser } from "@/lib/auth/session";
import { weights } from "@/server/container";
import { addWeight, deleteWeight, updateWeight } from "@/server/actions/weight.actions";
import { ActionForm, Field } from "@/components/forms/ActionForm";
import { WeightChart } from "@/components/charts/Charts";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { dayStr, fmtDate, todayStr } from "@/lib/dates";

export const metadata = { title: "Body weight" };

export default async function WeightPage() {
  const user = await requireUser();
  const entries = await weights.list(user.id);
  const u = user.weightUnit;
  return (
    <>
      <PageHeader title="Body weight" subtitle="Weigh in at a consistent time for a cleaner trend." />
      <section className="card mb-5" aria-labelledby="add">
        <h2 id="add" className="mb-3 font-semibold">Add entry</h2>
        <ActionForm action={addWeight} submitLabel="Save weight" resetOnSuccess>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={`Weight (${u})`} htmlFor="weight"><input id="weight" name="weight" required inputMode="decimal" pattern="[0-9]*[.]?[0-9]*" className="input" placeholder="80.5" /></Field>
            <Field label="Date" htmlFor="date"><input id="date" name="date" type="date" required defaultValue={todayStr()} className="input" /></Field>
            <Field label="Note (optional)" htmlFor="note"><input id="note" name="note" maxLength={300} className="input" /></Field>
          </div>
        </ActionForm>
      </section>
      <section className="card mb-5" aria-labelledby="trend"><h2 id="trend" className="mb-3 font-semibold">Trend</h2><WeightChart data={entries.map((e) => ({ date: dayStr(e.date), weight: e.weight }))} unit={u} /></section>
      <section aria-labelledby="hist">
        <h2 id="hist" className="mb-3 font-semibold">History</h2>
        {entries.length === 0 ? <EmptyState title="No weigh-ins yet" body="Add your first entry above to start your trend line." /> : (
          <ul className="space-y-2">
            {[...entries].reverse().map((e) => (
              <li key={e.id} className="card !p-3">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="font-semibold">{e.weight} {u}</p><p className="muted">{fmtDate(e.date)}{e.note ? ` · ${e.note}` : ""}</p></div>
                  <details className="text-right">
                    <summary className="btn btn-ghost btn-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">Edit</summary>
                    <div className="mt-3 w-[min(86vw,22rem)] rounded-xl border border-white/10 bg-ink-800 p-3 text-left">
                      <ActionForm action={updateWeight} submitLabel="Update">
                        <input type="hidden" name="id" value={e.id} />
                        <div className="space-y-3">
                          <Field label={`Weight (${u})`} htmlFor={`w${e.id}`}><input id={`w${e.id}`} name="weight" required inputMode="decimal" defaultValue={e.weight} className="input" /></Field>
                          <Field label="Date" htmlFor={`d${e.id}`}><input id={`d${e.id}`} name="date" type="date" required defaultValue={dayStr(e.date)} className="input" /></Field>
                          <Field label="Note" htmlFor={`n${e.id}`}><input id={`n${e.id}`} name="note" maxLength={300} defaultValue={e.note ?? ""} className="input" /></Field>
                        </div>
                      </ActionForm>
                      <ActionForm action={deleteWeight} submitLabel="Delete entry" submitClassName="btn btn-danger btn-sm mt-3" confirmMessage="Delete this entry?"><input type="hidden" name="id" value={e.id} /></ActionForm>
                    </div>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
