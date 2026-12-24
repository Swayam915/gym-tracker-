import Link from "next/link";
import { ChevronLeft, ChevronRight, Dumbbell, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { workouts } from "@/server/container";
import { splitCsv } from "@/lib/constants";
import { fmtDate } from "@/lib/dates";
import { setVolume } from "@/lib/analytics";
import { EmptyState, PageHeader } from "@/components/ui/primitives";

export const metadata = { title: "Workouts" };

export default async function WorkoutsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const page = Math.min(10_000, Math.max(1, parseInt(params.page ?? "1", 10) || 1));
  const { items, pages, total } = await workouts.page(user.id, page);
  return (
    <>
      <PageHeader title="Workout history" subtitle={total ? `${total} workouts logged` : undefined}
        action={<Link href="/workouts/new" className="btn btn-primary"><Plus className="h-4 w-4" aria-hidden /> New workout</Link>} />
      {items.length === 0 ? <EmptyState title="No workouts yet" body="Log your first session and it will show up here." href="/workouts/new" cta="Log workout" /> : (
        <ul className="space-y-3">
          {items.map((w) => {
            const sets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
            const vol = w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0);
            return (
              <li key={w.id}><Link href={`/workouts/${w.id}`} className="card block transition hover:border-brass-400/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 font-semibold">
                      <Dumbbell className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
                      <span>{w.name || splitCsv(w.muscleGroups).join(", ") || "Workout"}</span>
                    </p>
                    <p className="muted">{fmtDate(w.date)}{w.durationMin ? ` · ${w.durationMin} min` : ""}</p>
                  </div>
                  <p className="text-right text-sm text-zinc-400">{w.exercises.length} exercises<br />{sets} sets · {Math.round(vol).toLocaleString()}</p>
                </div>
                <p className="muted mt-2 line-clamp-1">{w.exercises.map((e) => e.exercise.name).join(" · ")}</p>
              </Link></li>
            );
          })}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-5 flex items-center justify-between">
          {page > 1 ? <Link className="btn btn-ghost" href={`/workouts?page=${page - 1}`}><ChevronLeft className="h-4 w-4" aria-hidden /> Newer</Link> : <span />}
          <span className="muted">Page {page} of {pages}</span>
          {page < pages ? <Link className="btn btn-ghost" href={`/workouts?page=${page + 1}`}>Older <ChevronRight className="h-4 w-4" aria-hidden /></Link> : <span />}
        </nav>
      )}
    </>
  );
}
