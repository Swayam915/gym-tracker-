"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Loader2, Plus, StickyNote, Trash2, X } from "lucide-react";
import { MUSCLE_GROUPS } from "@/lib/constants";
import { deleteWorkout, saveWorkout } from "@/server/actions/workout.actions";
import { ExercisePicker, MuscleChips, type ExerciseOption } from "./ExercisePicker";

type SetDraft = { key: string; weight: string; reps: string; rpe: string; notes: string };
type ExDraft = { key: string; exerciseId: string; name: string; notes: string; sets: SetDraft[] };
export type WorkoutDraft = { id?: string; date: string; name: string; muscleGroups: string[]; durationMin: string; notes: string; exercises: ExDraft[] };
export type DayOption = {
  id: string; routineName: string; active: boolean; name: string; muscleGroups: string[];
  exercises: { exerciseId: string; name: string; targetSets: number; targetReps: string; targetWeight: number | null }[];
};

const uid = () => crypto.randomUUID();
const blankSet = (weight = "", reps = ""): SetDraft => ({ key: uid(), weight, reps, rpe: "", notes: "" });
const localToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export function WorkoutForm({ exercises, days, initial, initialDayId, unit }: {
  exercises: ExerciseOption[]; days: DayOption[]; initial?: WorkoutDraft; initialDayId?: string; unit: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [d, setD] = useState<WorkoutDraft>(initial ?? { date: "", name: "", muscleGroups: [], durationMin: "", notes: "", exercises: [] });
  const [dayId, setDayId] = useState(initialDayId ?? "");
  const [noteOpen, setNoteOpen] = useState<Set<string>>(new Set());

  const applyDay = (id: string) => {
    setDayId(id);
    const day = days.find((x) => x.id === id);
    if (!day) return;
    setD((p) => ({
      ...p, name: day.name, muscleGroups: day.muscleGroups,
      exercises: day.exercises.map((e) => ({
        key: uid(), exerciseId: e.exerciseId, name: e.name, notes: "",
        sets: Array.from({ length: e.targetSets }, () => blankSet(e.targetWeight != null ? String(e.targetWeight) : "", String(parseInt(e.targetReps) || ""))),
      })),
    }));
  };
  useEffect(() => {
    if (!initial) setD((p) => (p.date ? p : { ...p, date: localToday() }));
    if (!initial && initialDayId) applyDay(initialDayId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patchEx = (key: string, fn: (e: ExDraft) => ExDraft) => setD((p) => ({ ...p, exercises: p.exercises.map((e) => (e.key === key ? fn(e) : e)) }));
  const patchSet = (ek: string, sk: string, patch: Partial<SetDraft>) => patchEx(ek, (e) => ({ ...e, sets: e.sets.map((s) => (s.key === sk ? { ...s, ...patch } : s)) }));
  const move = (i: number, dir: -1 | 1) => setD((p) => {
    const a = [...p.exercises]; const j = i + dir;
    if (j < 0 || j >= a.length) return p;
    [a[i], a[j]] = [a[j], a[i]];
    return { ...p, exercises: a };
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    for (const ex of d.exercises) for (const s of ex.sets) if (s.reps.trim() === "") return setError(`Enter reps for every set of ${ex.name}`);
    const payload = {
      date: d.date, name: d.name, muscleGroups: d.muscleGroups, notes: d.notes, sourceDayId: dayId || null,
      durationMin: d.durationMin ? Number(d.durationMin) : null,
      exercises: d.exercises.map((ex) => ({
        exerciseId: ex.exerciseId, notes: ex.notes,
        sets: ex.sets.map((s) => ({ weight: s.weight === "" ? 0 : Number(s.weight), reps: Number(s.reps), rpe: s.rpe ? Number(s.rpe) : null, notes: s.notes })),
      })),
    };
    start(async () => {
      const res = await saveWorkout(payload, d.id);
      if (!res.ok) return setError(res.error);
      router.push(`/workouts?msg=${encodeURIComponent(res.message ?? "Workout saved")}`);
      router.refresh();
    });
  };

  const remove = () => {
    if (!d.id || !window.confirm("Delete this workout? This can't be undone.")) return;
    start(async () => {
      const res = await deleteWorkout(d.id!);
      if (!res.ok) return setError(res.error);
      router.push("/workouts?msg=Workout deleted");
      router.refresh();
    });
  };

  const activeDays = days.filter((x) => x.active);
  return (
    <form onSubmit={submit} className="space-y-5">
      {!initial && days.length > 0 && (
        <section className="card" aria-labelledby="start-from">
          <h2 id="start-from" className="mb-3 font-semibold">Start from</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`chip ${dayId === "" ? "chip-on" : ""}`} onClick={() => { setDayId(""); setD((p) => ({ ...p, name: "", exercises: [], muscleGroups: [] })); }}>Blank workout</button>
            {activeDays.map((x) => <button key={x.id} type="button" className={`chip ${dayId === x.id ? "chip-on" : ""}`} onClick={() => applyDay(x.id)}>{x.name}</button>)}
          </div>
          {days.some((x) => !x.active) && (
            <select aria-label="Start from another routine" className="input mt-3" value={days.find((x) => x.id === dayId && !x.active)?.id ?? ""} onChange={(e) => e.target.value && applyDay(e.target.value)}>
              <option value="">Other routines…</option>
              {days.filter((x) => !x.active).map((x) => <option key={x.id} value={x.id}>{x.routineName} – {x.name}</option>)}
            </select>
          )}
          {activeDays.length > 0 && <p className="muted mt-2">Showing days from your active routine. You can change anything before saving.</p>}
        </section>
      )}

      <section className="card grid gap-4 sm:grid-cols-3">
        <div><label htmlFor="date" className="label">Date</label><input id="date" type="date" required className="input" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></div>
        <div><label htmlFor="wname" className="label">Workout name (optional)</label><input id="wname" className="input" maxLength={80} placeholder="e.g. Push day" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></div>
        <div><label htmlFor="dur" className="label">Duration (minutes)</label><input id="dur" inputMode="numeric" className="input" placeholder="60" value={d.durationMin} onChange={(e) => setD({ ...d, durationMin: e.target.value.replace(/\D/g, "") })} /></div>
        <div className="sm:col-span-3">
          <p className="label">Muscle groups trained</p>
          <MuscleChips options={MUSCLE_GROUPS} value={d.muscleGroups} onChange={(v) => setD({ ...d, muscleGroups: v })} />
        </div>
      </section>

      <section aria-label="Exercises" className="space-y-4">
        {d.exercises.length === 0 && <p className="muted rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center">No exercises yet. Search below to add your first one.</p>}
        {d.exercises.map((ex, i) => (
          <div key={ex.key} className="card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-semibold">{ex.name}</h3>
              <div className="flex">
                <button type="button" aria-label={`Move ${ex.name} up`} disabled={i === 0} className="btn btn-sm px-2 text-zinc-400 disabled:opacity-30" onClick={() => move(i, -1)}><ChevronUp className="h-4 w-4" /></button>
                <button type="button" aria-label={`Move ${ex.name} down`} disabled={i === d.exercises.length - 1} className="btn btn-sm px-2 text-zinc-400 disabled:opacity-30" onClick={() => move(i, 1)}><ChevronDown className="h-4 w-4" /></button>
                <button type="button" aria-label={`Remove ${ex.name}`} className="btn btn-sm px-2 text-red-300" onClick={() => setD((p) => ({ ...p, exercises: p.exercises.filter((x) => x.key !== ex.key) }))}><X className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-[2rem_1fr_1fr_4rem_auto] items-center gap-2 text-xs text-zinc-500">
              <span>Set</span><span>{unit}</span><span>Reps</span><span>RPE</span><span className="w-[84px]" />
            </div>
            <div className="mt-1 space-y-2">
              {ex.sets.map((s, j) => (
                <div key={s.key}>
                  <div className="grid grid-cols-[2rem_1fr_1fr_4rem_auto] items-center gap-2">
                    <span className="text-sm text-zinc-400">{j + 1}</span>
                    <input aria-label={`${ex.name} set ${j + 1} weight`} inputMode="decimal" className="input" value={s.weight} onChange={(e) => patchSet(ex.key, s.key, { weight: e.target.value.replace(/[^\d.]/g, "") })} />
                    <input aria-label={`${ex.name} set ${j + 1} reps`} inputMode="numeric" className="input" value={s.reps} onChange={(e) => patchSet(ex.key, s.key, { reps: e.target.value.replace(/\D/g, "") })} />
                    <input aria-label={`${ex.name} set ${j + 1} RPE`} inputMode="decimal" placeholder="–" className="input px-2 text-center" value={s.rpe} onChange={(e) => patchSet(ex.key, s.key, { rpe: e.target.value.replace(/[^\d.]/g, "") })} />
                    <div className="flex">
                      <button type="button" aria-label={`Note for set ${j + 1}`} className={`btn btn-sm px-2 ${s.notes ? "text-brass-300" : "text-zinc-500"}`} onClick={() => setNoteOpen((p) => { const x = new Set(p); x.has(s.key) ? x.delete(s.key) : x.add(s.key); return x; })}><StickyNote className="h-4 w-4" /></button>
                      <button type="button" aria-label={`Remove set ${j + 1}`} disabled={ex.sets.length === 1} className="btn btn-sm px-2 text-zinc-500 disabled:opacity-30" onClick={() => patchEx(ex.key, (e) => ({ ...e, sets: e.sets.filter((x) => x.key !== s.key) }))}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  {(noteOpen.has(s.key) || s.notes) && <input aria-label={`Set ${j + 1} note`} className="input mt-1 min-h-[36px] text-sm" placeholder="Set note" maxLength={300} value={s.notes} onChange={(e) => patchSet(ex.key, s.key, { notes: e.target.value })} />}
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => patchEx(ex.key, (e) => { const l = e.sets[e.sets.length - 1]; return { ...e, sets: [...e.sets, blankSet(l?.weight, l?.reps)] }; })}><Plus className="h-4 w-4" /> Add set</button>
              <input aria-label={`${ex.name} notes`} className="input min-h-[36px] flex-1 text-sm" placeholder="Exercise notes" maxLength={500} value={ex.notes} onChange={(e) => patchEx(ex.key, (x) => ({ ...x, notes: e.target.value }))} />
            </div>
          </div>
        ))}
        <div className="card"><ExercisePicker exercises={exercises} onPick={(e) => setD((p) => ({ ...p, exercises: [...p.exercises, { key: uid(), exerciseId: e.id, name: e.name, notes: "", sets: [blankSet()] }] }))} /></div>
      </section>

      <section className="card">
        <label htmlFor="notes" className="label">Workout notes</label>
        <textarea id="notes" rows={3} maxLength={2000} className="input py-2" placeholder="How did it feel?" value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} />
      </section>

      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <div className="sticky bottom-20 z-10 flex gap-3 md:static">
        <button type="submit" disabled={pending} className="btn btn-primary flex-1 shadow-lg md:flex-none">{pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} {d.id ? "Save changes" : "Save workout"}</button>
        {d.id && <button type="button" onClick={remove} disabled={pending} className="btn btn-danger">Delete</button>}
      </div>
    </form>
  );
}
