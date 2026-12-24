import Link from "next/link";
import { Activity, BarChart3, Calendar, Scale, TrendingUp, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { analytics } from "@/server/container";
import { resolveRange } from "@/lib/analytics";
import { dayStr, fmtDate } from "@/lib/dates";
import { ExerciseProgress, FrequencyChart, VolumeChart, WeightChart } from "@/components/charts/Charts";
import { DatePicker } from "@/components/ui/DatePicker";
import { BarList, EmptyState, PageHeader, Stat } from "@/components/ui/primitives";

export const metadata = { title: "Analytics" };
const RANGES = [["week", "Week"], ["month", "Month"], ["3m", "3 months"], ["year", "Year"]] as const;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const range = resolveRange(params.range, params.from, params.to);
  const r = await analytics.report(user.id, range);
  const u = user.weightUnit;
  return (
    <>
      <PageHeader title="Analytics" subtitle={`${fmtDate(range.from)} – ${fmtDate(range.to)}`} />
      <div className="card mb-5 space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Date range">
          {RANGES.map(([k, l]) => <Link key={k} href={`/analytics?range=${k}`} aria-current={range.key === k ? "true" : undefined} className={`chip ${range.key === k ? "chip-on" : ""}`}>{l}</Link>)}
        </div>
        <form className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="range" value="custom" />
          <div className="min-w-[175px]"><label htmlFor="from" className="label">From</label><DatePicker id="from" name="from" required defaultValue={dayStr(range.from)} /></div>
          <div className="min-w-[175px]"><label htmlFor="to" className="label">To</label><DatePicker id="to" name="to" required defaultValue={dayStr(range.to)} /></div>
          <button className={`btn ${range.key === "custom" ? "btn-primary" : "btn-ghost"}`}><Calendar className="h-4 w-4" aria-hidden /> Apply custom range</button>
        </form>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <Stat label="Workouts" value={r.totals.workouts} /><Stat label="Sets" value={r.totals.sets} /><Stat label={`Volume (${u})`} value={Math.round(r.totals.volume).toLocaleString()} />
      </div>
      {r.totals.workouts === 0 && r.weightSeries.length === 0 && <div className="mb-5"><EmptyState title="Nothing in this period" body="Try a longer range, or log a workout to start building analytics." href="/workouts/new" cta="Log workout" /></div>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="a1"><h2 id="a1" className="mb-3 flex items-center gap-2 font-semibold"><Scale className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Body-weight trend</h2><WeightChart data={r.weightSeries} unit={u} /></section>
        <section className="card" aria-labelledby="a2"><h2 id="a2" className="mb-3 flex items-center gap-2 font-semibold"><BarChart3 className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Workout frequency</h2><FrequencyChart byWeek={r.byWeek} byMonth={r.byMonth} /></section>
        <section className="card" aria-labelledby="a3"><h2 id="a3" className="mb-3 flex items-center gap-2 font-semibold"><Activity className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Training volume</h2><VolumeChart data={r.volumeSeries} unit={u} /></section>
        <section className="card" aria-labelledby="a4"><h2 id="a4" className="mb-3 flex items-center gap-2 font-semibold"><Activity className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Muscle-group distribution <span className="muted font-normal">(sets)</span></h2>
          {r.muscles.length ? <BarList items={r.muscles} /> : <p className="muted py-10 text-center">No sets logged in this period.</p>}</section>
        <section className="card lg:col-span-2" aria-labelledby="a5"><h2 id="a5" className="mb-3 flex items-center gap-2 font-semibold"><TrendingUp className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Exercise progression</h2><ExerciseProgress series={r.progress} unit={u} /></section>
        <section className="card lg:col-span-2" aria-labelledby="a6"><h2 id="a6" className="mb-3 flex items-center gap-2 font-semibold"><Trophy className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Personal records <span className="muted font-normal">(all time)</span></h2>
          {r.records.length === 0 ? <p className="muted py-6 text-center">Records appear as you log workouts.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-zinc-400"><tr><th className="py-2 pr-3 font-medium">Exercise</th><th className="py-2 pr-3 font-medium">Highest weight</th><th className="py-2 font-medium">Most reps</th></tr></thead>
              <tbody className="divide-y divide-white/10">{r.records.map((x) => (
                <tr key={x.name}><td className="py-2 pr-3 font-medium">{x.name}</td>
                  <td className="py-2 pr-3">{x.maxWeight} {u} <span className="text-zinc-500">({x.bestSet} · {fmtDate(x.weightDate, false)})</span></td>
                  <td className="py-2">{x.maxReps} <span className="text-zinc-500">({fmtDate(x.repsDate, false)})</span></td></tr>))}</tbody>
            </table></div>
          )}</section>
      </div>
    </>
  );
}
