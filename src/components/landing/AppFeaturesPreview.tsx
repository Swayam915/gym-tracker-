"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Flame,
  LayoutDashboard,
  Moon,
  Play,
  PlayCircle,
  Scale,
  Search,
  Settings,
  Target,
} from "lucide-react";
import {
  VERIFIED_YOUTUBE_IDS,
  getYoutubeThumbnailUrl,
} from "@/lib/data/correct-form-videos";

type DotCat = "push" | "pull" | "legs" | "arms";

type CalWorkout = {
  title: string;
  duration: string;
  cats: DotCat[];
  exercises: [string, string][];
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DEMO_CAL_WORKOUTS: Record<number, CalWorkout> = {
  2: { title: "Push Day", duration: "48 min", cats: ["push"], exercises: [["Barbell Bench Press", "4×6-8"], ["Overhead Press", "3×8-10"]] },
  4: { title: "Upper Power", duration: "58 min", cats: ["pull", "push", "arms"], exercises: [["Deadlift", "3×5"], ["Incline DB Press", "3×10"], ["Barbell Curl", "3×12"]] },
  6: { title: "Leg Day", duration: "62 min", cats: ["legs"], exercises: [["Back Squat", "4×6-8"], ["Romanian Deadlift", "3×10"]] },
  10: { title: "Push & Arms", duration: "52 min", cats: ["push", "arms"], exercises: [["Barbell Bench Press", "3×8"], ["Triceps Pushdown", "3×12"]] },
  12: { title: "Pull Day", duration: "56 min", cats: ["pull", "arms"], exercises: [["Lat Pulldown", "3×10"], ["Seated Cable Row", "3×12"], ["Hammer Curl", "3×12"]] },
  14: { title: "Leg Day", duration: "64 min", cats: ["legs"], exercises: [["Back Squat", "3×6"], ["Romanian Deadlift", "2×8"], ["Standing Calf Raise", "2×15"]] },
  18: { title: "Push & Arms", duration: "50 min", cats: ["push", "arms"], exercises: [["Incline DB Press", "3×10"], ["Lateral Raise", "3×15"], ["Overhead Extension", "3×12"]] },
  19: { title: "Pull Day", duration: "55 min", cats: ["pull", "arms"], exercises: [["Pull-Up", "3×8"], ["Barbell Row", "3×10"], ["Face Pull", "3×15"]] },
  21: { title: "Leg Day", duration: "64 min", cats: ["legs"], exercises: [["Back Squat", "3×6"], ["Romanian Deadlift", "2×8"], ["Leg Press", "2×12"], ["Standing Calf Raise", "2×15"]] },
};

const REST_WEEKDAYS = new Set([6]); // Sunday

function localTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function parseIsoParts(iso: string): { year: number; month: number } {
  const [year, month] = iso.split("-").map(Number);
  return { year, month: month - 1 };
}

type ResTab = "muscles" | "duration" | "prs";

type PreviewExercise = {
  name: string;
  short: string;
  muscle: string;
  ytId: string | null;
  alt: boolean;
};

const CF_PREVIEW_EXERCISES: PreviewExercise[] = [
  { name: "Barbell Bench Press", short: "Bench Press", muscle: "Chest", ytId: VERIFIED_YOUTUBE_IDS["Barbell Bench Press"] ?? null, alt: false },
  { name: "Back Squat", short: "Back Squat", muscle: "Quads", ytId: VERIFIED_YOUTUBE_IDS["Back Squat"] ?? null, alt: true },
  { name: "Deadlift", short: "Deadlift", muscle: "Back", ytId: VERIFIED_YOUTUBE_IDS.Deadlift ?? null, alt: false },
  { name: "Overhead Press", short: "Overhead Press", muscle: "Shoulders", ytId: VERIFIED_YOUTUBE_IDS["Overhead Press"] ?? null, alt: true },
  { name: "Pull-Up", short: "Pull-Up", muscle: "Back", ytId: VERIFIED_YOUTUBE_IDS["Pull-Up"] ?? null, alt: false },
  { name: "Barbell Row", short: "Barbell Row", muscle: "Back", ytId: VERIFIED_YOUTUBE_IDS["Barbell Row"] ?? null, alt: true },
];

function fmtShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function fmtDayMonth(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}

function PhoneBottomNav({ active }: { active: "dashboard" | "calendar" | "form" }) {
  return (
    <div className="m-bottom-nav" aria-hidden="true">
      <span className={`m-nav-item${active === "dashboard" ? " active" : ""}`}>
        <LayoutDashboard className="h-4 w-4" aria-hidden />
        <span>Dashboard</span>
      </span>
      <span className="m-nav-item">
        <Dumbbell className="h-4 w-4" aria-hidden />
        <span>Workout</span>
      </span>
      <span className="m-nav-item">
        <ClipboardList className="h-4 w-4" aria-hidden />
        <span>Plans</span>
      </span>
      <span className={`m-nav-item${active === "calendar" ? " active" : ""}`}>
        <Calendar className="h-4 w-4" aria-hidden />
        <span>Calendar</span>
      </span>
      <span className={`m-nav-item${active === "form" ? " active" : ""}`}>
        <PlayCircle className="h-4 w-4" aria-hidden />
        <span>Form</span>
      </span>
    </div>
  );
}

function FeatureBullets({ items }: { items: string[] }) {
  return (
    <ul className="tick">
      {items.map((text) => (
        <li key={text}>
          <Check className="tick-ic" aria-hidden />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

export function AppFeaturesPreview({ initialTodayIso }: { initialTodayIso: string }) {
  const initialParts = parseIsoParts(initialTodayIso);
  // Keep calendar pinned to the real current date (syncing to browser local TZ on mount)
  const [todayIso, setTodayIso] = useState(initialTodayIso);
  const [calYear, setCalYear] = useState(initialParts.year);
  const [calMonth, setCalMonth] = useState(initialParts.month);

  useEffect(() => {
    const localIso = localTodayIso();
    if (localIso !== initialTodayIso) {
      const parts = parseIsoParts(localIso);
      setTodayIso(localIso);
      setCalYear(parts.year);
      setCalMonth(parts.month);
    }
  }, [initialTodayIso]);

  const todayParts = parseIsoParts(todayIso);

  // Interactive Results tab state
  const [resTab, setResTab] = useState<ResTab>("muscles");

  const calCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(calYear, calMonth, 1));
    const offset = (firstDay.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(calYear, calMonth + 1, 0)).getUTCDate();
    const out: ({ empty: true } | { empty: false; day: number; iso: string; wd: number })[] = [];
    for (let i = 0; i < offset; i++) out.push({ empty: true });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const wd = (new Date(Date.UTC(calYear, calMonth, d)).getUTCDay() + 6) % 7;
      out.push({ empty: false, day: d, iso, wd });
    }
    while (out.length % 7 !== 0) out.push({ empty: true });
    return out;
  }, [calYear, calMonth]);

  const shiftMonth = (delta: number) => {
    let m = calMonth + delta;
    let y = calYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  return (
    <section className="sec" id="app-features">
      <div className="rv">
        <div className="D eyb">Features of the app</div>
        <h2 className="D sh">
          Calendar, dashboard, results &amp; <em>form.</em>
        </h2>
        <p className="sub">
          Designed mobile-first so every workout day, weekly snapshot, strength result, and exercise form clip fits cleanly in one hand.
        </p>
      </div>

      <div className="app-feat-list">
        {/* 1. CALENDAR VIEW (Left copy | Right mobile preview) */}
        <div className="app-feat-row rv">
          <div className="app-feat-copy">
            <div className="D eyb">Mobile preview</div>
            <h3 className="D sh-md">
              Calendar <em>view.</em>
            </h3>
            <p className="sub">
              A color-dot monthly calendar built for small screens so your whole month and the selected day&apos;s workout stay visible together without horizontal scrolling or truncated names.
            </p>
            <FeatureBullets
              items={[
                "Color-coded muscle dots for Push, Pull, Legs, Arms, and Rest days",
                "Tap any date to view its session details or pre-fill a new workout",
                "Quick month arrows and Today button to jump right back",
              ]}
            />
          </div>

          <div className="app-feat-visual m-tilt-stage" data-base-y="8">
            <div className="m-phone m-tilt-card m-tilt-like-dash" aria-label="Mobile calendar view preview">
              <div className="m-top">
                <span className="m-brand">
                  <Dumbbell className="h-[18px] w-[18px]" aria-hidden />
                  <span>Ironlog</span>
                </span>
                <span className="m-icon-btn" aria-hidden="true">
                  <Settings className="h-4 w-4" aria-hidden />
                </span>
              </div>

              <div className="m-body">
                <div className="m-head">
                  <div>
                    <div className="m-title">Calendar</div>
                    <div className="m-subtitle">Color-dot month keeps details in view.</div>
                  </div>
                  <span className="m-btn m-btn-static" aria-hidden="true">
                    History
                  </span>
                </div>

                <div className="m-cal-shell">
                  <div className="m-cal-top">
                    <div className="m-cal-nav">
                      <button type="button" className="m-cal-arrow" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span>
                        {MONTH_NAMES[calMonth]} {calYear}
                      </span>
                      <button type="button" className="m-cal-arrow" onClick={() => shiftMonth(1)} aria-label="Next month">
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="m-btn"
                      onClick={() => {
                        setCalYear(todayParts.year);
                        setCalMonth(todayParts.month);
                      }}
                    >
                      Today
                    </button>
                  </div>

                  <div className="m-cal-weekdays">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((wd) => (
                      <span key={wd} className="m-cal-wd">
                        {wd}
                      </span>
                    ))}
                  </div>

                  <div className="m-cal-grid">
                    {calCells.map((c, idx) => {
                      if (c.empty) return <span key={`e-${idx}`} className="m-cal-cell empty" aria-hidden />;
                      const isToday = c.iso === todayIso;
                      const wk = isToday ? undefined : DEMO_CAL_WORKOUTS[c.day];
                      const isRest = !isToday && !wk && REST_WEEKDAYS.has(c.wd);
                      return (
                        <div
                          key={c.iso}
                          className={`m-cal-cell${isToday ? " is-today selected" : ""}`}
                          aria-label={`${c.iso}${wk ? `: ${wk.title}` : isRest ? ": Rest" : ""}`}
                        >
                          <span className="m-day-num">{c.day}</span>
                          <span className="m-dots" aria-hidden="true">
                            {wk ? (
                              wk.cats.map((cat, ci) => <i key={`${c.iso}-${ci}`} className={`m-dot ${cat}`} />)
                            ) : isRest ? (
                              <Moon className="h-2.5 w-2.5" style={{ color: "var(--app-mut)" }} aria-hidden />
                            ) : null}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="m-cal-legend">
                    <div className="m-legend-row">
                      <span className="m-legend-item"><i className="m-dot push" />Push</span>
                      <span className="m-legend-item"><i className="m-dot pull" />Pull</span>
                      <span className="m-legend-item"><i className="m-dot legs" />Legs</span>
                      <span className="m-legend-item"><i className="m-dot arms" />Arms</span>
                      <span className="m-legend-item">
                        <Moon className="h-2.5 w-2.5" aria-hidden /> Rest
                      </span>
                    </div>
                  </div>
                </div>

                <div className="m-detail-card">
                  <div className="m-detail-head">
                    <div>
                      <div className="m-detail-date">{fmtShort(todayIso)}</div>
                      <div className="m-detail-title">No Workout Logged</div>
                    </div>
                    <span className="m-badge m-badge-open">Open</span>
                  </div>
                  <p className="m-detail-sub">
                    Tap below to pre-fill this date in Workout Logger.
                  </p>
                  <div className="m-detail-cta">
                    <span className="m-btn m-btn-primary m-btn-static" aria-hidden="true">
                      + Log for {fmtDayMonth(todayIso)}
                    </span>
                  </div>
                </div>
              </div>

              <PhoneBottomNav active="calendar" />
            </div>
          </div>
        </div>

        {/* 2. DASHBOARD PREVIEW (Left mobile preview | Right copy) */}
        <div className="app-feat-row reverse rv">
          <div className="app-feat-copy">
            <div className="D eyb">Daily snapshot</div>
            <h3 className="D sh-md">
              Dashboard <em>overview.</em>
            </h3>
            <p className="sub">
              Open the app and see today&apos;s scheduled workout, latest weigh-in, active streak, weekly workout bars, and plan adherence ring in one glance.
            </p>
            <FeatureBullets
              items={[
                "One-tap “Start Today’s Workout” pre-loads your routine day",
                "Track weekly adherence ring, streak count, and body-weight delta",
                "Full light and dark theme toggle right inside the workspace",
              ]}
            />
          </div>

          <div className="app-feat-visual m-tilt-stage" data-base-y="8">
            <div className="m-phone m-tilt-card" aria-label="Dashboard mobile preview">
              <div className="m-top">
                <span className="m-brand">
                  <Dumbbell className="h-[18px] w-[18px]" aria-hidden />
                  <span>Ironlog</span>
                </span>
                <span className="m-badge m-badge-gold">PPL Active</span>
              </div>

              <div className="m-body">
                <div className="m-head">
                  <div>
                    <div className="m-title">Dashboard</div>
                    <div className="m-subtitle">Active plan: Push / Pull / Legs</div>
                  </div>
                </div>

                <div className="m-dash-hero">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--app-sec)" }}>Today&apos;s Planned Workout</span>
                    <span className="m-badge m-badge-gold">Push</span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "var(--app-text)" }}>Push · Chest, Shoulders, Triceps</div>
                  <div style={{ fontSize: 11, color: "var(--app-sec)", margin: "4px 0 10px" }}>
                    Bench Press · Overhead Press · Incline DB Press · Lateral Raise
                  </div>
                  <button
                    type="button"
                    className="m-btn m-btn-primary m-btn-static"
                    disabled
                    aria-disabled="true"
                    style={{ width: "100%" }}
                  >
                    Start Today&apos;s Workout
                  </button>
                </div>

                <div className="m-dash-kpis">
                  <div className="m-kpi">
                    <div className="m-kpi-label">
                      <Scale className="h-3 w-3" aria-hidden />
                      Body Weight
                    </div>
                    <div className="m-kpi-val">69.1 kg</div>
                    <div className="m-kpi-sub" style={{ color: "var(--app-green-text)" }}>−0.3 kg vs earlier</div>
                  </div>
                  <div className="m-kpi">
                    <div className="m-kpi-label">
                      <Flame className="h-3 w-3" aria-hidden />
                      Streak
                    </div>
                    <div className="m-kpi-val">3 Days</div>
                    <div className="m-kpi-sub">Weekly: 1/6 · Mo: 9</div>
                  </div>
                  <div className="m-kpi">
                    <div className="m-kpi-label">
                      <Dumbbell className="h-3 w-3" aria-hidden />
                      Workouts
                    </div>
                    <div className="m-kpi-val">12</div>
                    <div className="m-kpi-sub">Logged sessions</div>
                  </div>
                  <div className="m-kpi">
                    <div className="m-ring-row">
                      <div>
                        <div className="m-kpi-label">
                          <Target className="h-3 w-3" aria-hidden />
                          Plan
                        </div>
                        <div className="m-kpi-val">42%</div>
                      </div>
                      <svg width="46" height="46" viewBox="0 0 56 56" aria-hidden="true">
                        <circle cx="28" cy="28" r="22" fill="none" stroke="var(--app-pill)" strokeWidth="6" />
                        <circle
                          cx="28"
                          cy="28"
                          r="22"
                          fill="none"
                          stroke="var(--app-accent)"
                          strokeWidth="6"
                          strokeDasharray="138.2"
                          strokeDashoffset="80.1"
                          strokeLinecap="round"
                          transform="rotate(-90 28 28)"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="m-detail-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, color: "var(--app-text)" }}>
                    <span>Weekly Workout Activity</span>
                    <span style={{ fontSize: 10.5, color: "var(--app-sec)" }}>Mon–Sun</span>
                  </div>
                  <div className="m-mini-bars">
                    {[["M", true], ["T", false], ["W", true], ["T", false], ["F", true], ["S", true], ["S", false]].map(([lbl, on], i) => (
                      <div key={i} className="m-mini-col">
                        <div className={`m-mini-bar${on ? "" : " off"}`} style={on ? { height: 40 } : undefined} />
                        <span>{lbl}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <PhoneBottomNav active="dashboard" />
            </div>
          </div>
        </div>

        {/* 3. DIFFERENT RESULTS BREAKDOWN (Left copy | Right mobile preview) */}
        <div className="app-feat-row rv">
          <div className="app-feat-copy">
            <div className="D eyb">Analytics &amp; insights</div>
            <h3 className="D sh-md">
              Different <em>results.</em>
            </h3>
            <p className="sub">
              Switch between Muscle Distribution, Avg Session Duration, and Personal Records to see exactly what is progressing and where to push next.
            </p>
            <FeatureBullets
              items={[
                "Monthly set balance across Back, Chest, Quads, Shoulders, and Arms",
                "Session duration breakdown up to 2 hours using matching dropdown brackets",
                "Auto-tracked PRs for highest weight and best reps on every exercise",
              ]}
            />
          </div>

          <div className="app-feat-visual m-tilt-stage" data-base-y="-8">
            <div className="m-phone m-tilt-card" aria-label="Interactive results mobile preview">
              <div className="m-top">
                <span className="m-brand">
                  <BarChart3 className="h-[18px] w-[18px]" aria-hidden />
                  <span>Results</span>
                </span>
                <span className="m-badge m-badge-green">Updated</span>
              </div>

              <div className="m-body">
                <div className="res-tabs" role="tablist" aria-label="Result view tabs">
                  {(
                    [
                      ["muscles", "Muscles"],
                      ["duration", "Session Time"],
                      ["prs", "PRs"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={resTab === key}
                      onClick={() => setResTab(key)}
                      className={`res-tab${resTab === key ? " active" : ""}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="m-detail-card">
                  {resTab === "muscles" && (
                    <div style={{ display: "grid", gap: 10 }}>
                      {[
                        ["Back", "24 sets", 100],
                        ["Quads", "16 sets", 67],
                        ["Chest", "14 sets", 58],
                        ["Shoulders", "11 sets", 46],
                      ].map(([name, val, pct]) => (
                        <div key={String(name)} className="m-bar-row">
                          <div className="m-bar-head">
                            <span>{name}</span>
                            <span>{val}</span>
                          </div>
                          <div className="m-bar-track">
                            <div className="m-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {resTab === "duration" && (
                    <div style={{ display: "grid", gap: 9 }}>
                      {[
                        ["< 30 mins", "1 session", 20],
                        ["30–45 mins", "2 sessions", 40],
                        ["45–60 mins", "5 sessions (Avg)", 100],
                        ["1hr – 1hr 15m", "3 sessions", 60],
                        ["1hr 15m – 1hr 30m", "1 session", 20],
                        ["1hr 30m – 2hr", "1 session", 20],
                      ].map(([label, val, pct]) => (
                        <div key={String(label)} className="m-bar-row">
                          <div className="m-bar-head">
                            <span>{label}</span>
                            <span>{val}</span>
                          </div>
                          <div className="m-bar-track">
                            <div className="m-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {resTab === "prs" && (
                    <ul className="m-detail-list" style={{ marginTop: 0 }}>
                      <li><span>Barbell Bench Press</span><strong>85 kg × 6</strong></li>
                      <li><span>Back Squat</span><strong>120 kg × 5</strong></li>
                      <li><span>Deadlift</span><strong>150 kg × 3</strong></li>
                      <li><span>Overhead Press</span><strong>55 kg × 6</strong></li>
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. CORRECT FORM (Left tall mobile preview | Right copy) */}
        <div className="app-feat-row reverse rv">
          <div className="app-feat-copy">
            <div className="D eyb">Technique library</div>
            <h3 className="D sh-md">
              Correct <em>form.</em>
            </h3>
            <p className="sub">
              Look up any lift right between sets and watch a YouTube-based reference video inside a clean pop-up without leaving Ironlog.
            </p>
            <FeatureBullets
              items={[
                "Instant search across all starter and custom exercises",
                "Tap any card to open the YouTube reference video pop-up",
              ]}
            />
          </div>

          <div className="app-feat-visual m-tilt-stage" data-base-y="8">
            <div className="m-phone m-phone-cf m-tilt-card" aria-label="Interactive correct form mobile preview">
              <div className="m-top">
                <span className="m-brand">
                  <Dumbbell className="h-[18px] w-[18px]" aria-hidden />
                  <span>Ironlog</span>
                </span>
                <span className="m-icon-btn" aria-hidden="true">
                  <Settings className="h-4 w-4" aria-hidden />
                </span>
              </div>

              <div className="m-body">
                <div>
                  <div className="m-title">Correct Form</div>
                  <div className="m-cf-quote">&ldquo;Find the correct form of the exercise.&rdquo;</div>
                </div>

                <div className="m-cf-search" aria-hidden="true">
                  <Search className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="m-cf-search-placeholder">Search any exercise...</span>
                </div>

                <div className="m-cf-label">
                  <PlayCircle className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--app-accent)" }} aria-hidden />
                  <span>YouTube-based reference videos</span>
                </div>

                <div className="m-cf-grid" aria-hidden="true">
                  {CF_PREVIEW_EXERCISES.map((ex) => {
                    const thumb = ex.ytId ? getYoutubeThumbnailUrl(ex.ytId) : null;
                    return (
                      <div key={ex.name} className="m-cf-card">
                        <div className={`m-cf-thumb${ex.alt ? " alt" : ""}`}>
                          {thumb && (
                            <img
                              src={thumb}
                              alt={`${ex.name} thumbnail`}
                              loading="lazy"
                            />
                          )}
                          <span className="m-cf-play-overlay">
                            <span className="m-cf-play">
                              <Play className="ml-0.5 h-3 w-3 fill-current" aria-hidden />
                            </span>
                          </span>
                        </div>
                        <div className="m-cf-info">
                          <div className="m-cf-title">{ex.short}</div>
                          <div className="m-cf-muscle">{ex.muscle}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <PhoneBottomNav active="form" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
