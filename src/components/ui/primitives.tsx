import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      <p className="muted mx-auto mt-1 max-w-sm">{body}</p>
      {href && cta && <Link href={href} className="btn btn-primary mt-4">{cta}</Link>}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="card">
      <p className="muted">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {sub && <p className={`mt-1 text-sm ${tone === "good" ? "text-emerald-400" : tone === "bad" ? "text-rose-400" : "text-zinc-400"}`}>{sub}</p>}
    </div>
  );
}

export function BarList({ items, unit = "" }: { items: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between text-sm"><span>{i.label}</span><span className="text-zinc-400">{i.value}{unit}</span></div>
          <div className="h-2 rounded-full bg-white/10" role="presentation"><div className="h-2 rounded-full bg-brass-400" style={{ width: `${(i.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Heatmap({ counts, weeks = 18, today }: { counts: Record<string, number>; weeks?: number; today: Date }) {
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - ((today.getUTCDay() + 6) % 7) - (weeks - 1) * 7));
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * 86_400_000);
    return { key: d.toISOString().slice(0, 10), future: d > today };
  });
  const shade = ["bg-white/5", "bg-brass-400/40", "bg-brass-400/70", "bg-brass-400"];
  return (
    <div className="overflow-x-auto" role="img" aria-label="Workout calendar for the last 18 weeks">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {cells.map((c) => (
          <div key={c.key} title={`${c.key}: ${counts[c.key] ?? 0} workout(s)`}
            className={`h-4 w-4 rounded-[4px] ${c.future ? "opacity-0" : shade[Math.min(3, counts[c.key] ?? 0)]}`} />
        ))}
      </div>
    </div>
  );
}
