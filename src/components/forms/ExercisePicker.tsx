"use client";
import { useId, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";

export type ExerciseOption = { id: string; name: string; primaryMuscle: string; equipment: string };

export function ExercisePicker({ exercises, onPick, label = "Add exercise" }: { exercises: ExerciseOption[]; onPick: (e: ExerciseOption) => void; label?: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return exercises.filter((e) => !s || e.name.toLowerCase().includes(s) || e.primaryMuscle.toLowerCase().includes(s)).slice(0, 8);
  }, [q, exercises]);

  return (
    <div className="relative">
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-zinc-500" aria-hidden />
        <input id={id} className="input pl-10" placeholder="Search exercises…" value={q} autoComplete="off"
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); if (e.key === "Enter") { e.preventDefault(); if (results[0]) { onPick(results[0]); setQ(""); setOpen(false); } } }} />
      </div>
      {open && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-white/10 bg-ink-800 p-1 shadow-xl">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-zinc-400">No match. Add it on the Exercises page.</li>}
          {results.map((e) => (
            <li key={e.id}>
              <button type="button" className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-white/5"
                onClick={() => { onPick(e); setQ(""); setOpen(false); }}>
                <span>{e.name}<span className="ml-2 text-xs text-zinc-500">{e.primaryMuscle} · {e.equipment}</span></span>
                <Plus className="h-4 w-4 text-brass-400" aria-hidden />
              </button>
            </li>
          ))}
          <li><button type="button" className="w-full px-3 py-2 text-left text-xs text-zinc-500" onClick={() => setOpen(false)}>Close</button></li>
        </ul>
      )}
    </div>
  );
}

export function MuscleChips({
  options,
  value,
  onChange,
  readOnly = false,
}: {
  options: readonly string[];
  value: string[];
  onChange?: (v: string[]) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Muscle groups">
      {options.map((m) => {
        const on = value.includes(m);
        if (readOnly || !onChange) {
          return (
            <span key={m} className={`chip pointer-events-none select-none ${on ? "chip-on" : ""}`}>
              {m}
            </span>
          );
        }
        return (
          <button
            key={m}
            type="button"
            aria-pressed={on}
            className={`chip ${on ? "chip-on" : ""}`}
            onClick={() => onChange(on ? value.filter((x) => x !== m) : [...value, m])}
          >
            {m}
          </button>
        );
      })}
    </div>
  );
}
