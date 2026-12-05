"use client";
import { useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { ActionResult } from "@/lib/errors";

function Submit({ label, className }: { label: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} {label}
    </button>
  );
}

/** One form wrapper for every server-action form: pending state, inline errors, success message. */
export function ActionForm({ action, submitLabel, children, className, submitClassName = "btn btn-primary", resetOnSuccess, confirmMessage }: {
  action: (fd: FormData) => Promise<ActionResult<unknown> | void>;
  submitLabel: string; children?: React.ReactNode; className?: string; submitClassName?: string;
  resetOnSuccess?: boolean; confirmMessage?: string;
}) {
  const [state, formAction] = useFormState<ActionResult<unknown> | null, FormData>(async (_prev, fd) => (await action(fd)) ?? null, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnSuccess) ref.current?.reset(); }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className} onSubmit={(e) => { if (confirmMessage && !window.confirm(confirmMessage)) e.preventDefault(); }}>
      {children}
      {state && !state.ok && <p role="alert" className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      {state?.ok && state.message && <p role="status" className="mt-3 text-sm text-emerald-400">{state.message}</p>}
      <Submit label={submitLabel} className={`${submitClassName} ${children ? "mt-4" : ""}`} />
    </form>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return <div><label htmlFor={htmlFor} className="label">{label}</label>{children}</div>;
}
