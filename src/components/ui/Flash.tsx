"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { sanitizeFlashMessage } from "@/lib/messages";

/** Shows ?msg=… as a short-lived toast (set by redirects after a successful save). */
export function Flash() {
  const msg = sanitizeFlashMessage(useSearchParams().get("msg"));
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    setShown(msg);
    const t = setTimeout(() => setShown(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);
  if (!shown) return null;
  return (
    <div role="status" className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-sm items-center gap-2 rounded-xl border border-emerald-400/30 bg-ink-800 px-4 py-3 text-sm shadow-xl">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden /> {shown}
    </div>
  );
}
