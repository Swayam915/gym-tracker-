"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Dumbbell, Eye, Moon, Pencil, Play, X } from "lucide-react";
import { buildWeeklySchedule, type RoutineLike } from "@/lib/routine-schedule";
import { ROUTINE_TYPES, ROUTINE_TYPE_LABEL, type RoutineType } from "@/lib/constants";
import { activateRoutine, deleteRoutine } from "@/server/actions/routine.actions";
import { ActionForm } from "@/components/forms/ActionForm";

interface PlanViewItem extends RoutineLike {
  isActive: boolean;
}

function ScheduleStrip({ plan }: { plan: PlanViewItem }) {
  const schedule = buildWeeklySchedule(plan);
  return (
    <div className="my-3 grid grid-cols-7 gap-1">
      {schedule.map((d) => (
        <div
          key={d.dayShort}
          className="min-w-0 overflow-hidden rounded-md px-1 py-1.5 text-center"
          style={{
            background: "var(--bg-input)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            {d.dayShort}
          </div>
          <div
            className="mt-0.5 truncate text-[11.5px] font-bold"
            style={{ color: d.rest ? "var(--text-muted)" : "var(--accent)" }}
          >
            {d.label}
          </div>
        </div>
      ))}
    </div>
  );
}

function firstWorkoutHref(plan: PlanViewItem): string {
  const schedule = buildWeeklySchedule(plan);
  const firstTrain = schedule.find((d) => !d.rest && d.dayId);
  const fallbackId = firstTrain?.dayId ?? plan.days[0]?.id;
  return fallbackId ? `/workouts/new?day=${fallbackId}` : "/workouts/new";
}

function planSubtitle(plan: PlanViewItem): string {
  const typeKey = (ROUTINE_TYPES.includes(plan.type as RoutineType) ? plan.type : "CUSTOM") as RoutineType;
  return `${ROUTINE_TYPE_LABEL[typeKey]} · ${plan.days.length} training day${plan.days.length === 1 ? "" : "s"}`;
}

export function PlansView({ plans }: { plans: PlanViewItem[] }) {
  const [viewPlanId, setViewPlanId] = useState<string | null>(null);
  const currentPlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const otherPlans = plans.filter((p) => p.id !== currentPlan?.id);
  const modalPlan = plans.find((p) => p.id === viewPlanId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      {currentPlan && (
        <div>
          <div
            className="mb-2 text-[13px] font-bold uppercase tracking-[0.06em]"
            style={{ color: "var(--accent)" }}
          >
            Current Plan
          </div>
          <div className="card card-3d planned-hero">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[21px] font-extrabold">{currentPlan.name}</h2>
                <p className="mt-0.5 text-[14.5px]" style={{ color: "var(--text-secondary)" }}>
                  {planSubtitle(currentPlan)}
                </p>
              </div>
              <span className="il-badge badge-gold">
                <Check className="h-3 w-3" aria-hidden /> Active
              </span>
            </div>

            <ScheduleStrip plan={currentPlan} />

            <div className="mt-2.5 flex flex-wrap gap-2">
              <Link href={firstWorkoutHref(currentPlan)} className="btn btn-primary btn-sm">
                <Play className="h-3.5 w-3.5" aria-hidden /> Start Workout
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setViewPlanId(currentPlan.id)}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden /> View Plan
              </button>
              <Link href={`/routines?edit=${currentPlan.id}`} className="btn btn-secondary btn-sm">
                <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit Plan
              </Link>
            </div>
          </div>
        </div>
      )}

      {otherPlans.length > 0 && (
        <div>
          <div
            className="mb-2 mt-1 text-[13px] font-bold uppercase tracking-[0.06em]"
            style={{ color: "var(--text-muted)" }}
          >
            Other Plans
          </div>
          <div className="il-grid-2">
            {otherPlans.map((p) => (
              <div key={p.id} className="card card-3d flex min-w-0 flex-col justify-between">
                <div>
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-[18.5px] font-extrabold">{p.name}</h2>
                      <p className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                        {planSubtitle(p)}
                      </p>
                    </div>
                  </div>

                  <ScheduleStrip plan={p} />
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Link href={firstWorkoutHref(p)} className="btn btn-primary btn-sm">
                    <Play className="h-3.5 w-3.5" aria-hidden /> Start Workout
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setViewPlanId(p.id)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden /> View Plan
                  </button>
                  <ActionForm action={activateRoutine} submitLabel="Set Active" submitClassName="btn btn-secondary btn-sm">
                    <input type="hidden" name="id" value={p.id} />
                  </ActionForm>
                  <Link href={`/routines?edit=${p.id}`} className="btn btn-secondary btn-sm">
                    <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                  </Link>
                  <ActionForm
                    action={deleteRoutine}
                    submitLabel="Delete"
                    submitClassName="btn btn-danger btn-sm"
                    confirmMessage={`Delete “${p.name}”?`}
                  >
                    <input type="hidden" name="id" value={p.id} />
                  </ActionForm>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {modalPlan && (
        <div
          className="il-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vp-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewPlanId(null);
          }}
        >
          <div className="il-modal">
            <div className="mb-3.5 flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="vp-title" className="text-lg font-extrabold">
                    {modalPlan.name}
                  </h2>
                  {modalPlan.isActive && (
                    <span className="il-badge badge-gold">
                      <Check className="h-3 w-3" aria-hidden /> Current Plan
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                  {planSubtitle(modalPlan)}
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewPlanId(null)}>
                <X className="h-3.5 w-3.5" aria-hidden /> Close
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {buildWeeklySchedule(modalPlan).map((d) => (
                <div
                  key={d.dayShort}
                  className="rounded-lg p-3"
                  style={{
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <strong className="text-sm">
                      {d.dayShort} · {d.label}
                    </strong>
                    <span className={`il-badge ${d.rest ? "badge-blue" : "badge-gold"}`}>
                      {d.rest ? (
                        <>
                          <Moon className="h-3 w-3" aria-hidden /> Rest
                        </>
                      ) : (
                        `${d.exercises.length} exercises`
                      )}
                    </span>
                  </div>
                  {d.rest ? (
                    <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Rest Day
                    </div>
                  ) : (
                    <div className="space-y-1 text-[13px]">
                      {d.exercises.map((ex, i) => (
                        <div key={`${d.dayShort}-${i}`} className="flex items-center gap-1.5 font-medium">
                          <Dumbbell className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
                          <span>
                            {ex.name}{" "}
                            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                              ({ex.sets}×{ex.reps}
                              {ex.targetWeight ? ` @ ${ex.targetWeight}` : ""})
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Link href={firstWorkoutHref(modalPlan)} className="btn btn-secondary btn-sm">
                <Play className="h-3.5 w-3.5" aria-hidden /> Start Workout
              </Link>
              <Link href={`/routines?edit=${modalPlan.id}`} className="btn btn-primary btn-sm">
                <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit Plan
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
