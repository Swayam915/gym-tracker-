"use client";

import Link from "next/link";
import { Check, Moon, Plus, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/ui/ThemeProvider";
import { AppFeaturesPreview } from "./AppFeaturesPreview";
import "./landing.css";

type LiftKey = "Bench" | "Squat" | "Deadlift";
type RoutineKey = "Push / Pull / Legs" | "Bro Split";

const LIFT_DATA: Record<LiftKey, number[]> = {
  Bench: [70, 72.5, 72.5, 75, 77.5, 77.5, 80, 80, 82.5, 82.5, 85, 85],
  Squat: [90, 92.5, 95, 95, 100, 102.5, 105, 107.5, 110, 115, 117.5, 120],
  Deadlift: [110, 115, 115, 120, 125, 130, 130, 135, 140, 145, 150, 150],
};

const ROUTINES: Record<RoutineKey, Record<string, [string, string][]>> = {
  "Push / Pull / Legs": {
    Push: [
      ["Barbell Bench Press", "4×6-8"],
      ["Overhead Press", "3×8-10"],
      ["Incline Dumbbell Press", "3×8-12"],
      ["Lateral Raise", "3×12-15"],
      ["Triceps Pushdown", "3×10-12"],
    ],
    Pull: [
      ["Deadlift", "3×5"],
      ["Pull-Up", "3×6-10"],
      ["Barbell Row", "3×8-10"],
      ["Face Pull", "3×12-15"],
      ["Barbell Curl", "3×8-12"],
    ],
    Legs: [
      ["Back Squat", "4×6-8"],
      ["Romanian Deadlift", "3×8-10"],
      ["Leg Press", "3×10-12"],
      ["Leg Curl", "3×10-12"],
      ["Standing Calf Raise", "4×12-15"],
    ],
  },
  "Bro Split": {
    Chest: [
      ["Barbell Bench Press", "4×6-8"],
      ["Incline Dumbbell Press", "3×8-12"],
      ["Cable Fly", "3×12-15"],
      ["Dips", "3×8-12"],
    ],
    Back: [
      ["Deadlift", "3×5"],
      ["Lat Pulldown", "3×8-12"],
      ["Barbell Row", "3×8-10"],
      ["One-Arm Dumbbell Row", "3×10-12"],
    ],
    Shoulders: [
      ["Overhead Press", "4×6-8"],
      ["Lateral Raise", "4×12-15"],
      ["Rear Delt Fly", "3×12-15"],
      ["Face Pull", "3×12-15"],
    ],
    Arms: [
      ["Barbell Curl", "3×8-12"],
      ["Skull Crusher", "3×8-12"],
      ["Hammer Curl", "3×10-12"],
      ["Triceps Pushdown", "3×10-12"],
    ],
    Legs: [
      ["Back Squat", "4×6-8"],
      ["Romanian Deadlift", "3×8-10"],
      ["Leg Press", "3×10-12"],
      ["Leg Extension", "3×12-15"],
      ["Standing Calf Raise", "4×12-15"],
    ],
  },
};

const HEATMAP_ON: boolean[] = (() => {
  let seed = 7;
  const out: boolean[] = [];
  for (let i = 0; i < 182; i++) {
    seed = (seed * 16807) % 2147483647;
    const r = seed / 2147483647;
    out.push(i % 7 < 5 ? r > 0.34 : r > 0.86);
  }
  return out;
})();

const DEMO_SETS: readonly [number, number][] = [
  [80, 8],
  [80, 7],
  [82.5, 6],
];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function LandingPage({ fontClass, initialTodayIso }: { fontClass: string; initialTodayIso: string }) {
  const { theme, toggleTheme } = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const pgRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<HTMLDivElement>(null);
  const psRef = useRef<HTMLDivElement>(null);
  const phRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const hmRef = useRef<HTMLDivElement>(null);

  const [jsReady, setJsReady] = useState(false);
  const [checksOn, setChecksOn] = useState(0);
  const [lift, setLift] = useState<LiftKey>("Bench");
  const [hmCount, setHmCount] = useState(0);
  const [hmLit, setHmLit] = useState(0);
  const [routine, setRoutine] = useState<RoutineKey>("Push / Pull / Legs");
  const [day, setDay] = useState("Push");

  const gyroRef = useRef({ x: 0, y: 0 });
  const permRef = useRef<(() => Promise<void>) | null>(null);

  // Scroll progress, reveal-on-scroll, stat counters, and phone checkmarks
  useEffect(() => {
    setJsReady(true);
    const rm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    const onScroll = () => {
      const h = document.documentElement;
      const max = Math.max(1, h.scrollHeight - h.clientHeight);
      if (pgRef.current) pgRef.current.style.width = `${(h.scrollTop / max) * 100}%`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const root = rootRef.current;
    const rvEls = root ? Array.from(root.querySelectorAll(".rv")) : [];
    const rvObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            rvObserver.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    rvEls.forEach((el) => rvObserver.observe(el));

    const once = (el: Element | null, fn: () => void) => {
      if (!el) return () => {};
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            obs.disconnect();
            fn();
          }
        },
        { threshold: 0.25 },
      );
      obs.observe(el);
      return () => obs.disconnect();
    };

    const timers: number[] = [];
    const cleanups: (() => void)[] = [];

    cleanups.push(
      once(psRef.current, () => {
        if (rm) {
          setChecksOn(10);
          return;
        }
        [0, 1, 2].forEach((i) => {
          timers.push(window.setTimeout(() => setChecksOn((c) => Math.max(c, i + 1)), 500 + i * 450));
        });
      }),
    );

    cleanups.push(
      once(hmRef.current, () => {
        if (rm) {
          setHmLit(182);
          setHmCount(HEATMAP_ON.filter(Boolean).length);
          return;
        }
        let t = 0;
        let lit = 0;
        const tick = () => {
          for (let j = 0; j < 4 && t < 182; j++, t++) {
            if (HEATMAP_ON[t]) lit++;
          }
          setHmLit(t);
          setHmCount(lit);
          if (t < 182) timers.push(window.setTimeout(tick, 22));
        };
        tick();
      }),
    );

    return () => {
      window.removeEventListener("scroll", onScroll);
      rvObserver.disconnect();
      cleanups.forEach((c) => c());
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Animate SVG line path whenever selected lift changes
  useEffect(() => {
    const ln = lineRef.current;
    if (!ln) return;
    const rm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    const len = ln.getTotalLength();
    ln.style.transition = "none";
    ln.style.strokeDasharray = `${len}`;
    ln.style.strokeDashoffset = rm ? "0" : `${len}`;
    ln.getBoundingClientRect();
    ln.style.transition = "stroke-dashoffset 1.6s ease";
    ln.style.strokeDashoffset = "0";
  }, [lift]);

  // 3D tilt controller (mouse hover, touch drag, deviceorientation)
  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return;
      gyroRef.current.x = clamp(e.gamma / 35, -1, 1);
      gyroRef.current.y = clamp(((e.beta || 0) - 50) / 35, -1, 1);
    };
    window.addEventListener("deviceorientation", onOrientation);

    let gRequested = false;
    permRef.current = async () => {
      if (gRequested) return;
      gRequested = true;
      try {
        const devOrient = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
        const devMotion = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
        await Promise.all([devOrient?.requestPermission?.(), devMotion?.requestPermission?.()]);
      } catch {
        // Ignore permission denial
      }
    };

    type ControllerOpts = { mh?: HTMLElement | null; my?: number; mx?: number; gy?: number; gx?: number };
    type Controller = {
      o: ControllerOpts;
      set: (y: number, x: number) => void;
      tx: number;
      ty: number;
      cx: number;
      cy: number;
      lx: number;
      drag: boolean;
      ly: number;
      lq: number;
      tm?: number;
    };

    const instances: Controller[] = [];
    const unbinds: (() => void)[] = [];

    const bind3d = (host: HTMLElement | null, set: (y: number, x: number) => void, o: ControllerOpts) => {
      if (!host) return;
      const s: Controller = { o, set, tx: 0, ty: 0, cx: 0, cy: 0, lx: 0, drag: false, ly: 9e9, lq: 9e9 };
      instances.push(s);
      const mh = o.mh || host;

      const onMoveHover = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = mh.getBoundingClientRect();
        s.ty = ((e.clientX - r.left) / r.width - 0.5) * (o.my ?? 30);
        s.tx = -((e.clientY - r.top) / r.height - 0.5) * (o.mx ?? 0);
      };
      const onLeave = (e: PointerEvent) => {
        if (e.pointerType === "mouse") {
          s.tx = 0;
          s.ty = 0;
        }
      };
      const onDown = (e: PointerEvent) => {
        if (e.pointerType === "mouse") return;
        s.drag = true;
        s.lx = e.clientX;
        if (s.tm) window.clearTimeout(s.tm);
      };
      const onDrag = (e: PointerEvent) => {
        if (e.pointerType === "mouse" || !s.drag) return;
        s.ty += (e.clientX - s.lx) * 0.7;
        s.lx = e.clientX;
      };
      const onUp = () => {
        if (!s.drag) return;
        s.drag = false;
        s.tm = window.setTimeout(() => {
          s.ty = Math.round(s.ty / 360) * 360;
        }, 1000);
      };

      mh.addEventListener("pointermove", onMoveHover);
      mh.addEventListener("pointerleave", onLeave);
      host.addEventListener("pointerdown", onDown);
      host.addEventListener("pointermove", onDrag);
      host.addEventListener("pointerup", onUp);
      host.addEventListener("pointercancel", onUp);

      unbinds.push(() => {
        mh.removeEventListener("pointermove", onMoveHover);
        mh.removeEventListener("pointerleave", onLeave);
        host.removeEventListener("pointerdown", onDown);
        host.removeEventListener("pointermove", onDrag);
        host.removeEventListener("pointerup", onUp);
        host.removeEventListener("pointercancel", onUp);
        if (s.tm) window.clearTimeout(s.tm);
      });
    };

    bind3d(
      sceneRef.current,
      (y, x) => {
        tlRef.current?.style.setProperty("--ry", `${y}deg`);
        tlRef.current?.style.setProperty("--rx", `${x}deg`);
      },
      { mh: heroRef.current, my: 30, mx: 24, gy: 28, gx: 18 },
    );
    const unwrapFlipY = (deg: number) => {
      const norm = (((deg % 360) + 540) % 360) - 180;
      return Math.abs(norm) > 90 ? norm - Math.sign(norm) * 180 : norm;
    };

    bind3d(
      psRef.current,
      (y, x) => {
        phRef.current?.style.setProperty("--py", `${unwrapFlipY(y - 8)}deg`);
        phRef.current?.style.setProperty("--px", `${x}deg`);
      },
      { my: 34, mx: 22, gy: 20, gx: 12 },
    );
    const tiltStages = rootRef.current
      ? Array.from(rootRef.current.querySelectorAll<HTMLElement>(".m-tilt-stage"))
      : [];
    for (const stage of tiltStages) {
      const card = stage.querySelector<HTMLElement>(".m-tilt-card");
      if (!card) continue;
      const baseY = Number(stage.dataset.baseY ?? -8);
      bind3d(
        stage,
        (y, x) => {
          card.style.setProperty("--py", `${unwrapFlipY(y + baseY)}deg`);
          card.style.setProperty("--px", `${x}deg`);
        },
        { my: 34, mx: 22, gy: 20, gx: 12 },
      );
    }

    let raf = 0;
    const loop = () => {
      const k = rm ? 0 : 1;
      for (const s of instances) {
        const o = s.o;
        const ey = s.ty + k * gyroRef.current.x * (o.gy ?? 20);
        const ex = s.tx + k * gyroRef.current.y * (o.gx ?? 0);
        s.cy += (ey - s.cy) * 0.14;
        s.cx += (ex - s.cx) * 0.14;
        if (Math.abs(s.cy - s.ly) > 0.03 || Math.abs(s.cx - s.lq) > 0.03) {
          s.ly = s.cy;
          s.lq = s.cx;
          s.set(s.cy, s.cx);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("deviceorientation", onOrientation);
      unbinds.forEach((u) => u());
    };
  }, []);

  const liftValues = LIFT_DATA[lift];
  const minLift = Math.min(...liftValues) - 5;
  const maxLift = Math.max(...liftValues) + 5;
  const chartPoints = liftValues.map((v, i) => [30 + i * (540 / (liftValues.length - 1)), 230 - ((v - minLift) / (maxLift - minLift)) * 200] as const);
  const lineD = chartPoints.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const lastPt = chartPoints[chartPoints.length - 1];

  const currentRoutineDays = Object.keys(ROUTINES[routine]);
  const activeDay = currentRoutineDays.includes(day) ? day : currentRoutineDays[0];

  return (
    <div ref={rootRef} data-theme={theme} className={`il-landing ${fontClass}${jsReady ? " js" : ""}`}>
      <div id="pg" ref={pgRef} />
      <nav>
        <div className="w">
          <span className="D logo">
            Iron<b>log</b>
          </span>
          <div className="nl">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#routines">Routines</a>
            <a href="#faq">FAQ</a>
          </div>
          <span className="row">
            <button
              type="button"
              className="theme-btn"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              title={theme === "light" ? "Switch to Black & Golden theme" : "Switch to Cream & Coral theme"}
            >
              {theme === "light" ? <Moon className="h-4 w-4" aria-hidden /> : <Sun className="h-4 w-4" aria-hidden />}
              <span className="theme-label">{theme === "light" ? "Dark" : "Light"}</span>
            </button>
            <Link className="b" href="/login">
              Log in
            </Link>
            <Link className="b p" href="/signup">
              Sign up
            </Link>
          </span>
        </div>
      </nav>

      <main>
        <div className="w">
          <section className="hero" ref={heroRef}>
            <div>
              <div className="D eyb">The gym log that does the maths</div>
              <h1 className="D">
                <span className="ln">
                  <span>Load the</span>
                </span>
                <span className="ln">
                  <span>
                    bar. <s>Log</s>
                  </span>
                </span>
                <span className="ln">
                  <span>the lift.</span>
                </span>
              </h1>
              <p className="lead">Every set becomes volume, records and body-weight trends, built for the gym floor.</p>
              <div className="row">
                <Link className="b p" href="/signup">
                  Start tracking free
                </Link>
                <Link className="b" href="/login">
                  I have an account
                </Link>
              </div>
              <p className="free">Free to start · Your data is private · Works great on your phone</p>
            </div>

            <div className="scene" ref={sceneRef} aria-hidden="true" onClick={() => permRef.current?.()}>
              <div className="tilt" ref={tlRef}>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <i key={i} className="ds" style={{ "--i": i } as React.CSSProperties} />
                ))}
                <div className="face">
                  <div className="rings" />
                </div>
                <div className="lab D">
                  25<small>KG</small>
                </div>
                <div className="face face-back">
                  <div className="rings" />
                </div>
                <div className="lab lab-back D">
                  25<small>KG</small>
                </div>
                <div className="chip c1 D">
                  <div>
                    <small>Volume</small>
                    <b>12,750 kg</b>
                  </div>
                </div>
                <div className="chip c2 D">
                  <div>
                    <small>Bench PR</small>
                    <b className="y">85 × 6</b>
                  </div>
                </div>
                <div className="chip c3 D">
                  <div>
                    <small>Streak</small>
                    <b>18 sessions</b>
                  </div>
                </div>
              </div>
              <div className="hint D">Drag the plate · tilt your phone</div>
            </div>
          </section>
        </div>

        <div className="w">
          <section className="sec show" id="features">
            <div className="rv">
              <div className="D eyb">Fast logging</div>
              <h2 className="D sh">
                Log a set in <em>two taps.</em>
              </h2>
              <p className="sub">
                Start from today’s routine day, tweak the sets and save. Add set copies the last one, so you only change what changed.
              </p>
              <ul className="tick">
                <li>
                  <Check className="tick-ic" aria-hidden />
                  <span>Weight, reps and optional RPE for every set</span>
                </li>
                <li>
                  <Check className="tick-ic" aria-hidden />
                  <span>Start from your active routine and adjust before saving</span>
                </li>
                <li>
                  <Check className="tick-ic" aria-hidden />
                  <span>Edit or delete any workout later</span>
                </li>
              </ul>
            </div>
            <div className="ps rv d1" ref={psRef}>
              <div className="ph" ref={phRef}>
                <h3 className="D">Push day</h3>
                <div className="ex">
                  Bench Press<span>Target 4 × 6–8</span>
                  <div>
                    {DEMO_SETS.map(([w, r], i) => (
                      <div key={i} className="set">
                        <span>
                          {i + 1} · {w} kg × {r}
                        </span>
                        <b className={`ok${i < checksOn ? " on" : ""}`}>
                          <Check className="h-4 w-4 stroke-[2.8]" aria-hidden />
                        </b>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="ex">
                  Overhead Press<span>Target 3 × 8–10</span>
                </div>
                <button className="add" type="button" disabled aria-disabled="true">
                  <Plus className="h-4 w-4 stroke-[2.6]" aria-hidden />
                  <span>Add set</span>
                </button>
              </div>
            </div>
          </section>

          <AppFeaturesPreview initialTodayIso={initialTodayIso} />

          <section className="sec" id="how">
            <div className="rv">
              <div className="D eyb">How it works</div>
              <h2 className="D sh">
                Three steps. <em>Zero spreadsheets.</em>
              </h2>
            </div>
            <div className="steps">
              <div className="sp rv">
                <i className="D">1</i>
                <h3 className="D">Pick a routine day</h3>
                <p>Push/Pull/Legs and Bro Split templates are ready on sign-up. Edit them or build your own week.</p>
              </div>
              <div className="sp rv d1">
                <i className="D">2</i>
                <h3 className="D">Log your sets</h3>
                <p>Weight, reps, RPE and notes. Quick enough to use between sets, one-handed.</p>
              </div>
              <div className="sp rv d2">
                <i className="D">3</i>
                <h3 className="D">Watch it add up</h3>
                <p>Volume, records, body weight and a calendar update the moment you save.</p>
              </div>
            </div>

            <div className="two">
              <div className="cc rv">
                <h3 className="D">Strength over 12 weeks</h3>
                <div className="tb" role="group" aria-label="Lift">
                  {(["Bench", "Squat", "Deadlift"] as LiftKey[]).map((k) => (
                    <button key={k} type="button" aria-pressed={lift === k} onClick={() => setLift(k)}>
                      {k}
                    </button>
                  ))}
                </div>
                <svg viewBox="0 0 600 250" role="img" aria-label="Rising strength chart">
                  <defs>
                    <linearGradient id="il-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={theme === "light" ? "#d9402b" : "#f5b642"} stopOpacity=".35" />
                      <stop offset="1" stopColor={theme === "light" ? "#d9402b" : "#f5b642"} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path id="ar" d={`${lineD} L570 245 L30 245Z`} />
                  <path id="ln" ref={lineRef} d={lineD} />
                  <circle id="dt" r="8" cx={lastPt[0]} cy={lastPt[1]} />
                </svg>
                <div className="row" style={{ justifyContent: "space-between", marginTop: 8 }}>
                  <div className="D big">{liftValues[liftValues.length - 1]} kg</div>
                  <div className="D cg" style={{ fontSize: 26 }}>
                    +{liftValues[liftValues.length - 1] - liftValues[0]} kg in 12 weeks
                  </div>
                </div>
              </div>

              <div className="cc rv d1">
                <h3 className="D">Workout calendar</h3>
                <div className="hm" ref={hmRef} role="img" aria-label="Six months of workouts">
                  {HEATMAP_ON.map((on, i) => (
                    <i key={i} className={i < hmLit && on ? "on" : undefined} />
                  ))}
                </div>
                <div className="D big">
                  <span>{hmCount}</span> <span style={{ fontSize: ".4em", color: "var(--mut)" }}>workouts in 6 months</span>
                </div>
              </div>
            </div>
          </section>

          <section className="sec" id="routines">
            <div className="rv">
              <div className="D eyb">Routines</div>
              <h2 className="D sh">
                A plan that <em>fits your week.</em>
              </h2>
              <p className="sub">Starter templates you can edit, or custom days with your own exercises, sets and target weights.</p>
            </div>
            <div className="rt rv">
              <div className="tb" role="group" aria-label="Routine">
                {(Object.keys(ROUTINES) as RoutineKey[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={routine === r}
                    onClick={() => {
                      setRoutine(r);
                      setDay(Object.keys(ROUTINES[r])[0]);
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="days" role="group" aria-label="Day">
                {currentRoutineDays.map((d) => (
                  <button key={d} type="button" aria-pressed={activeDay === d} onClick={() => setDay(d)}>
                    {d}
                  </button>
                ))}
              </div>
              <ul className="ls" key={`${routine}-${activeDay}`}>
                {ROUTINES[routine][activeDay].map(([name, target], i) => (
                  <li key={name} style={{ animationDelay: `${i * 60}ms` }}>
                    <span>{name}</span>
                    <b>{target}</b>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="sec" id="faq">
            <div className="rv">
              <div className="D eyb">Questions</div>
              <h2 className="D sh">
                Good to <em>know.</em>
              </h2>
            </div>
            <div className="rv" style={{ marginTop: 34 }}>
              <details open>
                <summary>Is Ironlog free?</summary>
                <p>You can sign up and start tracking for free.</p>
              </details>
              <details>
                <summary>Is my data private?</summary>
                <p>Yes. Every workout, routine and weight entry belongs to your account, and only you can see or change it.</p>
              </details>
              <details>
                <summary>Can I use pounds instead of kilograms?</summary>
                <p>Yes. Switch between kg and lb in Settings. It changes the labels, and your saved numbers stay as you entered them.</p>
              </details>
              <details>
                <summary>Can I build my own routine?</summary>
                <p>Yes. Start from Push/Pull/Legs or Bro Split, or create custom days with your own exercises, target sets, reps and weights.</p>
              </details>
            </div>
          </section>

          <section className="cta rv">
            <h2 className="D">Your next PR is one log away</h2>
            <p>Create your free account and log your first set today.</p>
            <Link className="b k" href="/signup">
              Start tracking free
            </Link>
            <Link className="b" href="/login">
              I have an account
            </Link>
          </section>

          <footer>
            <span className="D logo" style={{ fontSize: 24 }}>
              Iron<b>log</b>
            </span>
            <span>© Ironlog · Built for the gym floor</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
