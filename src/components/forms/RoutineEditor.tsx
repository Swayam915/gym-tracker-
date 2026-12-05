"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { MUSCLE_GROUPS, ROUTINE_TYPES, ROUTINE_TYPE_LABEL, type RoutineType } from "@/lib/constants";
import { saveRoutine } from "@/server/actions/routine.actions";
import { ExercisePicker, MuscleChips, type ExerciseOption } from "./ExercisePicker";

type Ex = { key: string; exerciseId: string; name: string; targetSets: string; targetReps: string; targetWeight: string };
type Day = { key: string; name: string; muscleGroups: string[]; exercises: Ex[] };
export type RoutineDraft = { id?: string; name: string; type: RoutineType; days: Day[] };

const uid = () => crypto.randomUUID();
export const draftFromRoutine = (r: { id: string; name: string; type: string; days: { name: string; muscleGroups: string; exercises: { exerciseId: string; targetSets: number; targetReps: string; targetWeight: number | null; exercise: { name: string } }[] }[] }): RoutineDraft => ({
  id: r.id, name: r.name, type: r.type as RoutineType,
  days: r.days.map((d) => ({ key: uid(), name: d.name, muscleGroups: d.muscleGroups ? d.muscleGroups.split(",") : [],
    exercises: d.exercises.map((e) => ({ key: uid(), exerciseId: e.exerciseId, name: e.exercise.name, targetSets: String(e.targetSets), targetReps: e.targetReps, targetWeight: e.targetWeight != null ? String(e.targetWeight) : "" })) })),
});
export const emptyDraft = (): RoutineDraft => ({ name: "", type: "CUSTOM", days: [{ key: uid(), name: "Day 1", muscleGroups: [], exercises: [] }] });

const swap = <T,>(a: T[], i: number, j: number) => { if (j < 0 || j >= a.length) return a; const c = [...a]; [c[i], c[j]] = [c[j], c[i]]; return c; };

export function RoutineEditor({ exercises, initial, unit }: { exercises: ExerciseOption[]; initial: RoutineDraft; unit: string }) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const patchDay = (k: string, fn: (x: Day) => Day) => setD((p) => ({ ...p, days: p.days.map((x) => (x.key === k ? fn(x) : x)) }));
  const patchEx = (dk: string, ek: string, patch: Partial<Ex>) => patchDay(dk, (x) => ({ ...x, exercises: x.exercises.map((e) => (e.key === ek ? { ...e, ...patch } : e)) }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload = {
      name: d.name, type: d.type,
      days: d.days.map((x) => ({ name: x.name, muscleGroups: x.muscleGroups, exercises: x.exercises.map((y) => ({
        exerciseId: y.exerciseId, targetSets: Number(y.targetSets) || 0, targetReps: y.targetReps, targetWeight: y.targetWeight === "" ? null : Number(y.targetWeight) })) })),
    };
    start(async () => {
      const res = await saveRoutine(payload, d.id);
      if (!res.ok) return setError(res.error);
      router.push("/routines?msg=Routine saved");
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="card grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="rname" className="label">Routine name</label><input id="rname" required maxLength={60} className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></div>
        <div><label htmlFor="rtype" className="label">Type</label>
          <select id="rtype" className="input" value={d.type} onChange={(e) => setD({ ...d, type: e.target.value as RoutineType })}>
            {ROUTINE_TYPES.map((t) => <option key={t} value={t}>{ROUTINE_TYPE_LABEL[t]}</option>)}
          </select></div>
      </section>

      {d.days.map((day, i) => (
        <section key={day.key} className="card space-y-4" aria-label={`Day ${i + 1}`}>
          <div className="flex items-end gap-2">
            <div className="flex-1"><label htmlFor={`d${day.key}`} className="label">Day name</label><input id={`d${day.key}`} required maxLength={60} className="input" value={day.name} onChange={(e) => patchDay(day.key, (x) => ({ ...x, name: e.target.value }))} /></div>
            <button type="button" aria-label="Move day up" disabled={i === 0} className="btn btn-ghost px-3 disabled:opacity-30" onClick={() => setD((p) => ({ ...p, days: swap(p.days, i, i - 1) }))}><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="Move day down" disabled={i === d.days.length - 1} className="btn btn-ghost px-3 disabled:opacity-30" onClick={() => setD((p) => ({ ...p, days: swap(p.days, i, i + 1) }))}><ArrowDown className="h-4 w-4" /></button>
            <button type="button" aria-label={`Delete ${day.name}`} disabled={d.days.length === 1} className="btn btn-danger px-3 disabled:opacity-30" onClick={() => setD((p) => ({ ...p, days: p.days.filter((x) => x.key !== day.key) }))}><Trash2 className="h-4 w-4" /></button>
          </div>
          <MuscleChips options={MUSCLE_GROUPS} value={day.muscleGroups} onChange={(v) => patchDay(day.key, (x) => ({ ...x, muscleGroups: v }))} />
          <ul className="space-y-3">
            {day.exercises.map((ex, j) => (
              <li key={ex.key} className="rounded-xl border border-white/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{ex.name}</span>
                  <span className="flex">
                    <button type="button" aria-label="Move exercise up" disabled={j === 0} className="btn btn-sm px-2 disabled:opacity-30" onClick={() => patchDay(day.key, (x) => ({ ...x, exercises: swap(x.exercises, j, j - 1) }))}><ArrowUp className="h-4 w-4" /></button>
                    <button type="button" aria-label="Move exercise down" disabled={j === day.exercises.length - 1} className="btn btn-sm px-2 disabled:opacity-30" onClick={() => patchDay(day.key, (x) => ({ ...x, exercises: swap(x.exercises, j, j + 1) }))}><ArrowDown className="h-4 w-4" /></button>
                    <button type="button" aria-label={`Remove ${ex.name}`} className="btn btn-sm px-2 text-red-300" onClick={() => patchDay(day.key, (x) => ({ ...x, exercises: x.exercises.filter((y) => y.key !== ex.key) }))}><Trash2 className="h-4 w-4" /></button>
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div><label className="label text-xs" htmlFor={`s${ex.key}`}>Sets</label><input id={`s${ex.key}`} inputMode="numeric" className="input" value={ex.targetSets} onChange={(e) => patchEx(day.key, ex.key, { targetSets: e.target.value.replace(/\D/g, "") })} /></div>
                  <div><label className="label text-xs" htmlFor={`r${ex.key}`}>Reps</label><input id={`r${ex.key}`} className="input" placeholder="8-12" maxLength={20} value={ex.targetReps} onChange={(e) => patchEx(day.key, ex.key, { targetReps: e.target.value })} /></div>
                  <div><label className="label text-xs" htmlFor={`w${ex.key}`}>Target {unit}</label><input id={`w${ex.key}`} inputMode="decimal" className="input" placeholder="–" value={ex.targetWeight} onChange={(e) => patchEx(day.key, ex.key, { targetWeight: e.target.value.replace(/[^\d.]/g, "") })} /></div>
                </div>
              </li>
            ))}
          </ul>
          <ExercisePicker exercises={exercises} onPick={(e) => patchDay(day.key, (x) => ({ ...x, exercises: [...x.exercises, { key: uid(), exerciseId: e.id, name: e.name, targetSets: "3", targetReps: "8-12", targetWeight: "" }] }))} />
        </section>
      ))}

      <button type="button" className="btn btn-ghost" onClick={() => setD((p) => ({ ...p, days: [...p.days, { key: uid(), name: `Day ${p.days.length + 1}`, muscleGroups: [], exercises: [] }] }))}><Plus className="h-4 w-4" /> Add day</button>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <div><button type="submit" disabled={pending} className="btn btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Save routine</button></div>
    </form>
  );
}
