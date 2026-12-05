import Link from "next/link";
import { CalendarRange, Dumbbell, Scale } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { analytics, routines } from "@/server/container";
import { splitCsv } from "@/lib/constants";
import { fmtDate, toDay, todayStr } from "@/lib/dates";
import { setVolume } from "@/lib/analytics";
import { BarList, EmptyState, Heatmap, PageHeader, Stat } from "@/components/ui/primitives";
import { ExerciseProgress, WeightChart } from "@/components/charts/Charts";

export const metadata = { title: "Dashboard" };

const delta = (v: number | null, unit: string) => (v === null ? "No earlier entry" : `${v > 0 ? "+" : ""}${v} ${unit}`);

export default async function Dashboard() {
  const user = await requireUser();
  const [d, active] = await Promise.all([analytics.dashboard(user.id), routines.active(user.id)]);
  const u = user.weightUnit;
  const volumeOf = (w: (typeof d.recent)[number]) => w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0);

  return (
    <>
      <PageHeader title={`Hey, ${user.name?.split(" ")[0] || "there"}`} subtitle="Here's where your training stands."
        action={<Link href="/workouts/new" className="btn btn-primary hidden sm:inline-flex"><Dumbbell className="h-4 w-4" aria-hidden /> Log workout</Link>} />

      <div className="mb-5 grid grid-cols-3 gap-3" aria-label="Quick actions">
        <Link href="/workouts/new" className="btn btn-primary flex-col py-3"><Dumbbell className="h-5 w-5" aria-hidden /> Log workout</Link>
        <Link href="/weight" className="btn btn-ghost flex-col py-3"><Scale className="h-5 w-5" aria-hidden /> Log weight</Link>
        <Link href="/routines" className="btn btn-ghost flex-col py-3"><CalendarRange className="h-5 w-5" aria-hidden /> Active routine</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Body weight" value={d.currentWeight ? `${d.currentWeight.value} ${u}` : "–"}
          sub={d.currentWeight ? <>Week {delta(d.weekDelta, u)}<br />Month {delta(d.monthDelta, u)}</> : <Link href="/weight" className="underline">Log your weight</Link>} />
        <Stat label="This week" value={d.weekCount} sub={d.weekCount === 1 ? "workout" : "workouts"} />
        <Stat label="This month" value={d.monthCount} sub={d.monthCount === 1 ? "workout" : "workouts"} />
        <Stat label="Streak" value={d.streak} sub="sessions, one rest day allowed" />
      </div>

      {d.totalWorkouts === 0 ? (
        <div className="mt-5"><EmptyState title="Log your first workout" body={active ? `Your ${active.name} routine is ready. Pick a day and start logging.` : "Create a routine, or log a blank workout."} href="/workouts/new" cta="Log workout" /></div>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="wt"><h2 id="wt" className="mb-3 font-semibold">Body-weight progress</h2><WeightChart data={d.weightSeries} unit={u} /></section>
        <section className="card" aria-labelledby="mg"><h2 id="mg" className="mb-3 font-semibold">Most-trained muscle groups <span className="muted font-normal">(sets, last 30 days)</span></h2>
          {d.muscles.length ? <BarList items={d.muscles.slice(0, 6)} /> : <p className="muted py-6 text-center">Muscle data appears after your first workout.</p>}</section>
        <section className="card lg:col-span-2" aria-labelledby="ep"><h2 id="ep" className="mb-3 font-semibold">Exercise performance</h2><ExerciseProgress series={d.progress} unit={u} /></section>
        <section className="card" aria-labelledby="cal"><h2 id="cal" className="mb-3 font-semibold">Workout calendar</h2><Heatmap counts={d.heat} today={toDay(todayStr())} /></section>
        <section className="card" aria-labelledby="rc"><h2 id="rc" className="mb-3 font-semibold">Recent activity</h2>
          {d.recent.length === 0 ? <p className="muted py-6 text-center">Nothing logged yet.</p> : (
            <ul className="divide-y divide-white/10">
              {d.recent.map((w) => (
                <li key={w.id}><Link href={`/workouts/${w.id}`} className="flex min-h-[56px] items-center justify-between gap-3 py-2 hover:text-brass-300">
                  <span><span className="block font-medium">{w.name || splitCsv(w.muscleGroups).join(", ") || "Workout"}</span><span className="muted">{fmtDate(w.date, false)} · {w.exercises.length} exercises</span></span>
                  <span className="text-sm text-zinc-400">{Math.round(volumeOf(w)).toLocaleString()} {u}</span></Link></li>
              ))}
            </ul>
          )}</section>
      </div>
    </>
  );
}
