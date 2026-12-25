"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeftRight,
  BookOpen,
  Check,
  ClipboardList,
  Loader2,
  Send,
  Shield,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  findSmartSwaps,
  type AiExerciseOption,
  type OverloadTarget,
  type ReadinessSummary,
  type SwapConstraint,
} from "@/lib/ai/coach";
import type { RoutineInput } from "@/lib/validation/schemas";
import {
  askAiCoach,
  explainExerciseSwap,
  generateAiPlan,
  generateWeeklyRecap,
  saveGeneratedRoutine,
} from "@/server/actions/ai.actions";
import { SelectDropdown } from "@/components/ui/SelectDropdown";

type TabKey = "coach" | "overload" | "planner" | "readiness" | "swap";
type ChatMessage = {
  role: "user" | "model";
  text: string;
  citations?: string[];
};

const QUICK_PROMPTS = [
  "What should I focus on in my next workout?",
  "Am I progressing or plateauing on my main lifts?",
  "Which muscle groups have lower volume this month?",
  "How is my body weight trending vs my training?",
];

const SWAP_CONSTRAINTS: { value: SwapConstraint; label: string }[] = [
  { value: "no-barbell", label: "No Barbell" },
  { value: "at-home", label: "At Home / Minimal Equipment" },
  { value: "joint-friendly", label: "Joint-Friendly / Machine & Cable" },
];

export function AiCoachClient({
  unit,
  aiConfigured,
  activePlanName,
  overloadTargets,
  readiness,
  exercises,
  initialCitations,
}: {
  unit: string;
  aiConfigured: boolean;
  activePlanName: string | null;
  overloadTargets: OverloadTarget[];
  readiness: ReadinessSummary;
  exercises: AiExerciseOption[];
  initialCitations: string[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("coach");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // 1. RAG Coach state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "model",
      text: activePlanName
        ? `Ask me about your ${activePlanName} split, logged lifts, volume balance, or body weight trend. Your name, email, and account ID are never shared with the AI service.`
        : "Ask me about your logged lifts, volume balance, or body weight trend. Your name, email, and account ID are never shared with the AI service.",
      citations: initialCitations,
    },
  ]);
  const [question, setQuestion] = useState("");

  // 3. Plan Generator state
  const [goal, setGoal] = useState<"Hypertrophy" | "Strength" | "Fat Loss" | "General Fitness">("Hypertrophy");
  const [daysPerWeek, setDaysPerWeek] = useState("4");
  const [equipment, setEquipment] = useState<"Full Gym" | "Dumbbells Only" | "Home / Bodyweight">("Full Gym");
  const [sessionLength, setSessionLength] = useState<"30-45" | "45-60" | "60-75">("45-60");
  const [generated, setGenerated] = useState<{ plan: RoutineInput; namesById: Record<string, string> } | null>(null);

  // 4. Readiness recap state
  const [recap, setRecap] = useState<string | null>(null);

  // 5. Smart Swap state
  const [swapSourceId, setSwapSourceId] = useState(exercises[0]?.id ?? "");
  const [constraint, setConstraint] = useState<SwapConstraint>("no-barbell");
  const [swapCue, setSwapCue] = useState<{ swapId: string; text: string } | null>(null);

  const swaps = swapSourceId ? findSmartSwaps(exercises, swapSourceId, constraint) : [];
  const sourceEx = exercises.find((e) => e.id === swapSourceId) ?? null;

  const switchTab = (next: TabKey) => {
    setError(null);
    setTab(next);
  };

  const sendQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setError(null);
    setQuestion("");
    const historyForApi = messages.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 750) }));
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);

    start(async () => {
      const res = await askAiCoach({ question: trimmed, history: historyForApi });
      if (!res.ok || !res.data) {
        setError(!res.ok ? res.error : "Could not get a response from AI Coach.");
        return;
      }
      setMessages((prev) => [...prev, { role: "model", text: res.data!.reply, citations: res.data!.citations }]);
    });
  };

  const runPlanGenerator = () => {
    setError(null);
    start(async () => {
      const res = await generateAiPlan({
        goal,
        daysPerWeek: Number(daysPerWeek),
        equipment,
        sessionLength,
      });
      if (!res.ok || !res.data) {
        setError(!res.ok ? res.error : "Could not generate a plan.");
        return;
      }
      setGenerated(res.data);
    });
  };

  const savePlan = () => {
    if (!generated) return;
    setError(null);
    start(async () => {
      const res = await saveGeneratedRoutine(generated.plan);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/routines?msg=AI plan saved and activated");
      router.refresh();
    });
  };

  const runWeeklyRecap = () => {
    setError(null);
    start(async () => {
      const res = await generateWeeklyRecap();
      if (!res.ok || !res.data) {
        setError(!res.ok ? res.error : "Could not generate weekly recap.");
        return;
      }
      setRecap(res.data.recap);
    });
  };

  const runSwapCue = (swapId: string) => {
    if (!swapSourceId) return;
    setError(null);
    start(async () => {
      const res = await explainExerciseSwap({ sourceId: swapSourceId, swapId, constraint });
      if (!res.ok || !res.data) {
        setError(!res.ok ? res.error : "Could not load coaching cue.");
        return;
      }
      setSwapCue({ swapId, text: res.data.cue });
    });
  };

  const tabs: { key: TabKey; label: string; icon: typeof Sparkles }[] = [
    { key: "coach", label: "RAG Coach", icon: Sparkles },
    { key: "overload", label: "Overload Targets", icon: TrendingUp },
    { key: "planner", label: "Plan Generator", icon: ClipboardList },
    { key: "readiness", label: "Readiness Check", icon: Activity },
    { key: "swap", label: "Smart Swap", icon: ArrowLeftRight },
  ];

  return (
    <div className="il-stack">
      <div className="il-page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="il-page-title flex items-center gap-2">
            <Sparkles className="h-6 w-6" style={{ color: "var(--accent)" }} aria-hidden />
            <span>AI Coach</span>
          </h1>
          <p className="il-page-subtitle">
            AI-powered training Q&amp;A and plan builder alongside instant analytics over your Ironlog history.
          </p>
        </div>
        <span className={`il-badge ${aiConfigured ? "badge-green" : "badge-gold"}`}>
          {aiConfigured ? (
            <>
              <Check className="h-3 w-3" aria-hidden /> AI Ready
            </>
          ) : (
            "AI Not Configured"
          )}
        </span>
      </div>

      {/* Tab Bar */}
      <div className="card !p-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="AI Coach tools">
          {tabs.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchTab(key)}
                className={`chip gap-1.5 font-semibold ${active ? "chip-on" : ""}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm font-medium"
          style={{
            background: "var(--red-soft)",
            border: "1px solid var(--red-border)",
            color: "var(--red-text)",
          }}
        >
          {error}
        </div>
      )}

      {/* 1. RAG COACH */}
      {tab === "coach" && (
        <div className="il-grid-2 lg:!grid-cols-[1.45fr_1fr]">
          <section className="card flex flex-col gap-3">
            <div className="il-card-title !mb-0">
              <span>Ask your training history</span>
              <span className="il-badge badge-gold">Anonymized SQL RAG</span>
            </div>

            <div className="flex max-h-[380px] flex-col gap-2.5 overflow-y-auto pr-1">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user" ? "self-end" : "self-start"
                  }`}
                  style={
                    m.role === "user"
                      ? {
                          background: "var(--accent-soft)",
                          border: "1px solid var(--accent-border-soft)",
                          color: "var(--text-primary)",
                        }
                      : {
                          background: "var(--bg-input)",
                          border: "1px solid var(--border-subtle)",
                          color: "var(--text-primary)",
                        }
                  }
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.citations.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            background: "var(--bg-pill)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          <BookOpen className="h-3 w-3 shrink-0" aria-hidden />
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {pending && (
                <div
                  className="inline-flex items-center gap-2 self-start rounded-xl px-3.5 py-2.5 text-sm"
                  style={{ background: "var(--bg-input)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}
                >
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Thinking…
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={pending}
                  onClick={() => sendQuestion(p)}
                  className="chip !min-h-[30px] text-xs"
                >
                  {p}
                </button>
              ))}
            </div>

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(question);
              }}
            >
              <input
                className="input"
                value={question}
                maxLength={500}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about your lifts, streak, muscle balance, or weight…"
                disabled={pending}
              />
              <button type="submit" disabled={pending || !question.trim()} className="btn btn-primary shrink-0">
                {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
                <span>Send</span>
              </button>
            </form>
          </section>

          <section className="card space-y-3">
            <div className="il-card-title !mb-0">
              <span className="inline-flex items-center gap-2">
                <Shield className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden />
                Privacy &amp; How It Works
              </span>
            </div>
            <ul className="space-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              <li>Queries run strictly server-side using your verified session cookie.</li>
              <li>Only anonymized workout stats, PRs, weights, and routine structure are sent to the AI service — never your name, email, or user ID.</li>
              <li>Protected by a per-user limit of 15 AI requests/hour to keep usage fair.</li>
              <li>Overload Targets, Readiness Check, and Smart Swap run locally in TypeScript with zero API calls.</li>
            </ul>
          </section>
        </div>
      )}

      {/* 2. PROGRESSIVE OVERLOAD TARGETS */}
      {tab === "overload" && (
        <section className="card">
          <div className="il-card-title">
            <span>Progressive Overload Targets</span>
            <span className="il-badge badge-green">Instant · No API Quota Used</span>
          </div>
          {overloadTargets.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
              Log a few workouts first and your next-session weight and rep targets will appear here automatically.
            </p>
          ) : (
            <div className="il-grid-2">
              {overloadTargets.map((t) => (
                <div
                  key={t.exerciseId}
                  className="rounded-xl p-3.5"
                  style={{ background: "var(--bg-input)", border: "1px solid var(--border-subtle)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[15px]">{t.name}</strong>
                    <span
                      className={`il-badge ${
                        t.action === "increase" ? "badge-green" : t.action === "add-reps" ? "badge-gold" : "badge-blue"
                      }`}
                    >
                      {t.badge}
                    </span>
                  </div>
                  <div className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {t.primaryMuscle} · Last: {t.lastMaxWeight > 0 ? `${t.lastMaxWeight} ${unit}` : `${t.lastMaxReps} reps`} ({t.lastDate}) · {t.sessionsLogged} session{t.sessionsLogged === 1 ? "" : "s"}
                  </div>
                  <div className="mt-2 text-sm font-bold" style={{ color: "var(--accent)" }}>
                    Next target: {t.nextTarget}
                  </div>
                  <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {t.rationale}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. AI PLAN GENERATOR */}
      {tab === "planner" && (
        <section className="card space-y-4">
          <div className="il-card-title !mb-0">
            <span>AI Custom Plan Generator</span>
            <span className="il-badge badge-gold">Validated with Zod · Preview First</span>
          </div>

          <div className="il-grid-4">
            <div>
              <label htmlFor="ai-goal" className="label">Goal</label>
              <SelectDropdown
                id="ai-goal"
                value={goal}
                onChange={(v) => setGoal(v as typeof goal)}
                options={["Hypertrophy", "Strength", "Fat Loss", "General Fitness"]}
              />
            </div>
            <div>
              <label htmlFor="ai-days" className="label">Days / Week</label>
              <SelectDropdown
                id="ai-days"
                value={daysPerWeek}
                onChange={setDaysPerWeek}
                options={[
                  { value: "3", label: "3 days" },
                  { value: "4", label: "4 days" },
                  { value: "5", label: "5 days" },
                  { value: "6", label: "6 days" },
                ]}
              />
            </div>
            <div>
              <label htmlFor="ai-equip" className="label">Equipment</label>
              <SelectDropdown
                id="ai-equip"
                value={equipment}
                onChange={(v) => setEquipment(v as typeof equipment)}
                options={["Full Gym", "Dumbbells Only", "Home / Bodyweight"]}
              />
            </div>
            <div>
              <label htmlFor="ai-len" className="label">Session Length</label>
              <SelectDropdown
                id="ai-len"
                value={sessionLength}
                onChange={(v) => setSessionLength(v as typeof sessionLength)}
                options={[
                  { value: "30-45", label: "30–45 mins" },
                  { value: "45-60", label: "45–60 mins" },
                  { value: "60-75", label: "1hr – 1hr 15m" },
                ]}
              />
            </div>
          </div>

          <button type="button" disabled={pending} onClick={runPlanGenerator} className="btn btn-primary">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
            <span>Generate Plan</span>
          </button>

          {generated && (
            <div
              className="space-y-3 rounded-xl p-4"
              style={{ background: "var(--bg-input)", border: "1px solid var(--accent-border)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold">{generated.plan.name}</h3>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {generated.plan.days.length} training days · Exercises matched strictly to your Ironlog library
                  </p>
                </div>
                <button type="button" disabled={pending} onClick={savePlan} className="btn btn-primary btn-sm">
                  {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
                  <span>Save &amp; Activate in Plans</span>
                </button>
              </div>
              <div className="il-grid-2">
                {generated.plan.days.map((d, i) => (
                  <div
                    key={`${d.name}-${i}`}
                    className="rounded-lg p-3"
                    style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
                  >
                    <strong className="text-sm">{d.name}</strong>
                    <div className="mb-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                      {d.muscleGroups.join(", ")}
                    </div>
                    <ul className="space-y-1 text-xs">
                      {d.exercises.map((e, ei) => (
                        <li key={`${e.exerciseId}-${ei}`}>
                          • {generated.namesById[e.exerciseId] ?? e.exerciseId} ({e.targetSets}×{e.targetReps})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. WEEKLY READINESS & BALANCE CHECK */}
      {tab === "readiness" && (
        <section className="card space-y-4">
          <div className="il-card-title !mb-0">
            <span>Weekly Readiness &amp; Balance Check</span>
            <button type="button" disabled={pending} onClick={runWeeklyRecap} className="btn btn-secondary btn-sm">
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Sparkles className="h-3.5 w-3.5" aria-hidden />}
              <span>Generate Weekly Recap</span>
            </button>
          </div>

          <div className="il-grid-3">
            <div
              className="rounded-xl p-4"
              style={{
                background: readiness.recoveryStatus === "High Load" ? "var(--accent-soft)" : "var(--green-soft)",
                border: `1px solid ${readiness.recoveryStatus === "High Load" ? "var(--accent-border)" : "var(--green-border)"}`,
              }}
            >
              <strong style={{ color: readiness.recoveryStatus === "High Load" ? "var(--accent)" : "var(--green-text)" }}>
                Recovery: {readiness.recoveryStatus}
              </strong>
              <p className="mt-1.5 text-sm">{readiness.recoveryDetail}</p>
            </div>

            <div className="rounded-xl p-4" style={{ background: "var(--bg-input)", border: "1px solid var(--border-subtle)" }}>
              <strong style={{ color: "var(--accent)" }}>Volume Balance (30d)</strong>
              <p className="mt-1.5 text-sm">
                {readiness.topMuscle
                  ? `Highest: ${readiness.topMuscle.label} (${readiness.topMuscle.value} sets).`
                  : "Log workouts to calculate muscle volume balance."}
                {readiness.lowMuscles.length > 0 &&
                  ` Lower: ${readiness.lowMuscles.map((m) => `${m.label} (${m.value})`).join(", ")}.`}
              </p>
            </div>

            <div className="rounded-xl p-4" style={{ background: "var(--bg-input)", border: "1px solid var(--border-subtle)" }}>
              <strong>Deload &amp; Streak</strong>
              <p className="mt-1.5 text-sm">
                Streak: <strong>{readiness.streak} day{readiness.streak === 1 ? "" : "s"}</strong>
                {readiness.weightDelta14d != null &&
                  ` · 14d weight: ${readiness.weightDelta14d > 0 ? "+" : ""}${readiness.weightDelta14d} ${unit}`}
                . {readiness.deloadNote}
              </p>
            </div>
          </div>

          {recap && (
            <div
              className="rounded-xl p-4 text-sm leading-relaxed"
              style={{ background: "var(--accent-soft)", border: "1px solid var(--accent-border)" }}
            >
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Weekly Recap
              </div>
              <p>{recap}</p>
            </div>
          )}
        </section>
      )}

      {/* 5. SMART EXERCISE SWAP */}
      {tab === "swap" && (
        <section className="card space-y-4">
          <div className="il-card-title !mb-0">
            <span>Smart Exercise Swap</span>
            <span className="il-badge badge-green">Matched in your library</span>
          </div>

          <div className="il-grid-2">
            <div>
              <label htmlFor="sw-ex" className="label">Replace exercise</label>
              <SelectDropdown
                id="sw-ex"
                value={swapSourceId}
                onChange={(v) => {
                  setSwapSourceId(v);
                  setSwapCue(null);
                }}
                options={exercises.map((e) => ({ value: e.id, label: `${e.name} (${e.primaryMuscle})` }))}
              />
            </div>
            <div>
              <label htmlFor="sw-c" className="label">Constraint</label>
              <SelectDropdown
                id="sw-c"
                value={constraint}
                onChange={(v) => {
                  setConstraint(v as SwapConstraint);
                  setSwapCue(null);
                }}
                options={SWAP_CONSTRAINTS}
              />
            </div>
          </div>

          {swaps.length === 0 ? (
            <p className="py-6 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
              No matching alternate found for {sourceEx?.name ?? "that exercise"} under this constraint. Try another constraint.
            </p>
          ) : (
            <div className="il-grid-2">
              {swaps.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col justify-between gap-2 rounded-xl p-3.5"
                  style={{ background: "var(--bg-input)", border: "1px solid var(--border-subtle)" }}
                >
                  <div>
                    <strong className="text-[15px]">{s.name}</strong>
                    <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      {s.primaryMuscle} · {s.equipment}
                    </div>
                    <p className="mt-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                      {s.reason}
                    </p>
                    {swapCue?.swapId === s.id && (
                      <p
                        className="mt-2 rounded-lg px-2.5 py-2 text-xs leading-relaxed"
                        style={{ background: "var(--accent-soft)", border: "1px solid var(--accent-border-soft)" }}
                      >
                        {swapCue.text}
                      </p>
                    )}
                  </div>
                  <div>
                    <button type="button" disabled={pending} onClick={() => runSwapCue(s.id)} className="btn btn-secondary btn-sm">
                      {pending ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <Sparkles className="h-3 w-3" aria-hidden />}
                      <span>Form tip</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
