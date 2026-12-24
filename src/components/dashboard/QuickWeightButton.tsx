"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { DatePicker } from "@/components/ui/DatePicker";
import { addWeight } from "@/server/actions/weight.actions";

export function QuickWeightButton({
  currentWeight,
  todayIso,
  unit,
}: {
  currentWeight: number | null;
  todayIso: string;
  unit: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [weight, setWeight] = useState(currentWeight != null ? String(currentWeight) : "74");
  const [date, setDate] = useState(todayIso);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.set("date", date);
    fd.set("weight", weight);
    start(async () => {
      const res = await addWeight(fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setWeight(currentWeight != null ? String(currentWeight) : "74");
          setDate(todayIso);
          setOpen(true);
        }}
        className="btn btn-secondary btn-sm mt-2 w-full"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden /> Log Weight
      </button>

      {open && (
        <div
          className="il-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qw-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="il-modal" style={{ maxWidth: 420 }}>
            <div className="mb-3.5 flex items-center justify-between">
              <h2 id="qw-title" className="text-[17px] font-extrabold">
                Log Body Weight
              </h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>
                <X className="h-3.5 w-3.5" aria-hidden /> Close
              </button>
            </div>
            <form onSubmit={submit} className="flex flex-col gap-3">
              <div>
                <label htmlFor="qw-date" className="mb-1.5 block text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                  Date
                </label>
                <DatePicker id="qw-date" required value={date} onChange={setDate} />
              </div>
              <div>
                <label htmlFor="qw-val" className="mb-1.5 block text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                  Weight ({unit})
                </label>
                <input
                  id="qw-val"
                  type="number"
                  step="0.1"
                  required
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="input"
                />
              </div>
              {error && (
                <p role="alert" className="rounded-lg px-3 py-2 text-xs" style={{ background: "var(--red-soft)", color: "var(--red-text)" }}>
                  {error}
                </p>
              )}
              <button type="submit" disabled={pending} className="btn btn-primary w-full">
                {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Save Weight
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
