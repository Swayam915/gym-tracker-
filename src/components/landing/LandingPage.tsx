"use client";

import Link from "next/link";
import { Check, Flame, Moon, Plus, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTheme, type ThemeMode } from "@/components/ui/ThemeProvider";
import "./landing.css";

type LiftKey = "Bench" | "Squat" | "Deadlift";
type RoutineKey = "Push / Pull / Legs" | "Bro Split";

const LIFT_DATA: Record<LiftKey, number[]> = {
  Bench: [70, 72.5, 72.5, 75, 77.5, 77.5, 80, 80, 82.5, 82.5, 85, 85],
  Squat: [90, 92.5, 95, 95, 100, 102.5, 105, 107.5, 110, 115, 117.5, 120],
  Deadlift: [110, 115, 115, 120, 125, 130, 130, 135, 140, 145, 150, 150],
};

const getPlateSpec = (theme: ThemeMode): Record<number, [number, number, string]> => ({
  2.5: [12, 84, "#5b5b60"],
  5: [16, 116, "#9a9aa0"],
  10: [20, 160, "#f5f5f5"],
  20: [26, 214, theme === "light" ? "#0f766e" : "#dba02a"],
  25: [30, 246, theme === "light" ? "#d9402b" : "#f5b642"],
});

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

const PR_CARDS = [
  {
    id: "squat",
    label: "Squat record, tap to flip",
    weight: "120",
    reps: " KG × 5",
    name: "Squat",
    gain: "+30 KG",
    bars: [38, 46, 55, 62, 78, 100],
    est: "Est. 1-rep max 140 kg",
  },
  {
    id: "bench",
    label: "Bench record, tap to flip",
    weight: "85",
    reps: " KG × 6",
    name: "Bench",
    gain: "+15 KG",
    bars: [48, 55, 62, 70, 82, 100],
    est: "Est. 1-rep max 102 kg",
  },
  {
    id: "deadlift",
    label: "Deadlift record, tap to flip",
    weight: "150",
    reps: " KG × 3",
    name: "Deadlift",
    gain: "+40 KG",
    bars: [36, 48, 58, 70, 84, 100],
    est: "Est. 1-rep max 165 kg",
  },
] as const;

const RING_EXERCISES: readonly [string, string, string][] = [
  ["Chest", "Barbell Bench Press", "Barbell"],
  ["Legs", "Back Squat", "Barbell"],
  ["Back", "Deadlift", "Barbell"],
  ["Shoulders", "Overhead Press", "Barbell"],
  ["Back", "Pull-Up", "Bodyweight"],
  ["Arms", "Barbell Curl", "Barbell"],
  ["Glutes", "Hip Thrust", "Barbell"],
  ["Abs", "Hanging Leg Raise", "Bodyweight"],
];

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

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function LandingPage({ fontClass }: { fontClass: string }) {
  const { theme, toggleTheme } = useTheme();
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;
  const rootRef = useRef<HTMLDivElement>(null);
  const pgRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<HTMLDivElement>(null);
  const psRef = useRef<HTMLDivElement>(null);
  const phRef = useRef<HTMLDivElement>(null);
  const bbwRef = useRef<HTMLDivElement>(null);
  const bbsRef = useRef<HTMLDivElement>(null);
  const twRef = useRef<HTMLDivElement>(null);
  const twrRef = useRef<HTMLDivElement>(null);
  const rgwRef = useRef<HTMLDivElement>(null);
  const rgRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const hmRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  const [jsReady, setJsReady] = useState(false);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [sets, setSets] = useState<[number, number][]>([
    [80, 8],
    [80, 7],
    [82.5, 6],
  ]);
  const [checksOn, setChecksOn] = useState(0);
  const [plates, setPlates] = useState<number[]>([25, 20, 10]);
  const [barBump, setBarBump] = useState(false);
  const [lift, setLift] = useState<LiftKey>("Bench");
  const [hmCount, setHmCount] = useState(0);
  const [hmLit, setHmLit] = useState(0);
  const [twVisible, setTwVisible] = useState(false);
  const [routine, setRoutine] = useState<RoutineKey>("Push / Pull / Legs");
  const [day, setDay] = useState("Push");
  const [floorCount, setFloorCount] = useState(0);
  const [floorKg, setFloorKg] = useState(0);
  const [isCoarse, setIsCoarse] = useState(false);
  const [tiltEnabled, setTiltEnabled] = useState(false);

  const gyroRef = useRef({ x: 0, y: 0 });
  const permRef = useRef<(() => Promise<void>) | null>(null);
  const physicsActionsRef = useRef<{
    spawn: (x?: number) => void;
    rain: (n: number) => void;
    shake: () => void;
    clear: () => void;
  } | null>(null);

  // Scroll progress, reveal-on-scroll, stat counters, and phone checkmarks
  useEffect(() => {
    setJsReady(true);
    setIsCoarse(window.matchMedia("(pointer:coarse)").matches);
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
      once(statsRef.current, () => {
        if (!statsRef.current) return;
        const els = Array.from(statsRef.current.querySelectorAll<HTMLElement>("[data-n]"));
        els.forEach((el) => {
          const target = Number(el.dataset.n || 0);
          const decimals = Number(el.dataset.d || 0);
          const prefix = el.dataset.pre || "";
          let start: number | null = null;
          const step = (ts: number) => {
            start = start ?? ts;
            const p = rm ? 1 : Math.min(1, (ts - start) / 1800);
            const v = target * (1 - Math.pow(1 - p, 4));
            el.textContent =
              prefix + v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }),
    );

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

    cleanups.push(
      once(twRef.current, () => {
        setTwVisible(true);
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
        setTiltEnabled(true);
      } catch {
        // Ignore permission denial
      }
    };

    type ControllerOpts = { mh?: HTMLElement | null; my?: number; mx?: number; gy?: number; gx?: number; keep?: boolean; idle?: number };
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
        if (e.pointerType === "mouse" && !o.keep) {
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
        if (!o.keep) {
          s.tm = window.setTimeout(() => {
            s.ty = Math.round(s.ty / 360) * 360;
          }, 1000);
        }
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
    bind3d(
      psRef.current,
      (y, x) => {
        phRef.current?.style.setProperty("--py", `${y - 8}deg`);
        phRef.current?.style.setProperty("--px", `${x}deg`);
      },
      { my: 34, mx: 22, gy: 20, gx: 12 },
    );
    bind3d(
      bbwRef.current,
      (y) => {
        bbsRef.current?.style.setProperty("--by", `${y}deg`);
      },
      { my: 30, gy: 18 },
    );
    bind3d(
      twRef.current,
      (y, x) => {
        twrRef.current?.style.setProperty("--ty", `${y - 25}deg`);
        twrRef.current?.style.setProperty("--tx", `${x}deg`);
      },
      { my: 50, mx: 12, gy: 12, gx: 8, keep: true, idle: 7 },
    );

    let raf = 0;
    const loop = (t: number) => {
      const k = rm ? 0 : 1;
      for (const s of instances) {
        const o = s.o;
        const ey = s.ty + k * gyroRef.current.x * (o.gy ?? 20) + (o.idle && !rm && !s.drag ? Math.sin(t / 1400) * o.idle : 0);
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

  // Plate-drop 2D physics canvas
  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const cx = cv.getContext("2d");
    if (!cx) return;

    const rm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    const PR: Record<number, number> = { 2.5: 19, 5: 24, 10: 30, 20: 38, 25: 45 };
    const PW = [2.5, 5, 5, 10, 10, 20, 25];

    type Body = { x: number; y: number; vx: number; vy: number; r: number; a: number; va: number; w: number; c: string; tx: number; ty: number };
    const bodies: Body[] = [];
    let W = 0;
    let H = 0;
    let running = false;
    let hold: Body | null = null;
    let down: { x: number; y: number; moved: boolean } | null = null;
    let autoRain = false;
    let last = 0;
    let lastKg = -1;
    let lastCount = -1;
    let lastShake = 0;
    let raf = 0;
    const rainTimers: number[] = [];

    const resize = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      W = r.width;
      H = r.height;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      for (const b of bodies) {
        b.x = clamp(b.x, b.r, W - b.r);
        b.y = Math.min(b.y, H - b.r);
      }
    };

    const spawn = (x?: number, w?: number) => {
      const weight = w ?? PW[(Math.random() * PW.length) | 0];
      if (bodies.length >= 40) bodies.shift();
      const r = PR[weight] * (W < 520 ? 0.78 : 1);
      const px = x ?? W * (0.2 + Math.random() * 0.6);
      const spec = getPlateSpec(themeRef.current);
      bodies.push({
        x: clamp(px, r, Math.max(r, W - r)),
        y: -r,
        vx: (Math.random() - 0.5) * 160,
        vy: 0,
        r,
        a: Math.random() * 6.3,
        va: (Math.random() - 0.5) * 8,
        w: weight,
        c: spec[weight][2],
        tx: px,
        ty: -r,
      });
    };

    const rain = (n: number) => {
      for (let i = 0; i < n; i++) {
        rainTimers.push(window.setTimeout(() => spawn(Math.random() * W), i * 140));
      }
    };

    const shake = () => {
      for (const b of bodies) {
        b.vy -= 700 + Math.random() * 500;
        b.vx += (Math.random() - 0.5) * 700;
        b.va += (Math.random() - 0.5) * 10;
      }
    };

    const clear = () => {
      bodies.length = 0;
      hold = null;
      lastKg = -1;
      lastCount = -1;
      setFloorKg(0);
      setFloorCount(0);
    };

    physicsActionsRef.current = { spawn, rain, shake, clear };

    const hit = (x: number, y: number) => {
      for (let i = bodies.length - 1; i >= 0; i--) {
        if (Math.hypot(bodies[i].x - x, bodies[i].y - y) < bodies[i].r) return bodies[i];
      }
      return null;
    };

    const step = (dt: number) => {
      const gx = gyroRef.current.x * 0.9;
      for (const a of bodies) {
        if (a === hold) {
          a.vx = (a.tx - a.x) * 22;
          a.vy = (a.ty - a.y) * 22;
        } else {
          a.vx += gx * 1500 * dt;
          a.vy += 1500 * dt;
          a.vx *= 0.999;
        }
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.a += a.va * dt;
        if (a.y > H - a.r) {
          a.y = H - a.r;
          if (a.vy > 0) a.vy *= -0.35;
          a.vx *= 0.98;
          a.va += (a.vx / a.r - a.va) * 0.15;
        }
        if (a.x < a.r) {
          a.x = a.r;
          a.vx = Math.abs(a.vx) * 0.5;
        }
        if (a.x > W - a.r) {
          a.x = W - a.r;
          a.vx = -Math.abs(a.vx) * 0.5;
        }
      }

      const n = bodies.length;
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const a = bodies[i];
            const b = bodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            const m = a.r + b.r;
            if (d < m && d > 0.01) {
              const nx = dx / d;
              const ny = dy / d;
              const ma = a.r * a.r;
              const mb = b.r * b.r;
              const tot = ma + mb;
              const overlap = m - d;
              a.x -= (nx * overlap * mb) / tot;
              a.y -= (ny * overlap * mb) / tot;
              b.x += (nx * overlap * ma) / tot;
              b.y += (ny * overlap * ma) / tot;
              const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
              if (rv < 0) {
                const q = (-1.3 * rv) / (1 / ma + 1 / mb);
                a.vx -= (q * nx) / ma;
                a.vy -= (q * ny) / ma;
                b.vx += (q * nx) / mb;
                b.vy += (q * ny) / mb;
                const tv = -(b.vx - a.vx) * ny + (b.vy - a.vy) * nx;
                a.va += tv * 0.004;
                b.va += tv * 0.004;
              }
            }
          }
        }
      }
    };

    const draw = () => {
      const isLight = themeRef.current === "light";
      const spec = getPlateSpec(themeRef.current);
      cx.clearRect(0, 0, W, H);
      const grad = cx.createLinearGradient(0, H - 30, 0, H);
      grad.addColorStop(0, isLight ? "rgba(217,64,43,0)" : "rgba(245,182,66,0)");
      grad.addColorStop(1, isLight ? "rgba(217,64,43,.14)" : "rgba(245,182,66,.14)");
      cx.fillStyle = grad;
      cx.fillRect(0, H - 30, W, 30);

      for (const b of bodies) {
        const r = b.r;
        const fillColor = spec[b.w]?.[2] ?? b.c;
        const s = 1 - Math.min(0.75, Math.max(0, H - b.y - r) / H);
        cx.fillStyle = `rgba(0,0,0,${0.4 * s})`;
        cx.beginPath();
        cx.ellipse(b.x, H - 5, r * s, r * 0.14 * s, 0, 0, 6.3);
        cx.fill();

        cx.save();
        cx.translate(b.x, b.y);
        cx.fillStyle = "rgba(0,0,0,.55)";
        cx.beginPath();
        cx.arc(4, 5, r, 0, 6.3);
        cx.fill();

        cx.fillStyle = fillColor;
        cx.beginPath();
        cx.arc(0, 0, r, 0, 6.3);
        cx.fill();

        const rg = cx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
        rg.addColorStop(0, "rgba(255,255,255,.5)");
        rg.addColorStop(0.5, "rgba(255,255,255,0)");
        rg.addColorStop(1, "rgba(0,0,0,.45)");
        cx.fillStyle = rg;
        cx.fill();

        cx.strokeStyle = "rgba(0,0,0,.35)";
        cx.lineWidth = 2;
        cx.beginPath();
        cx.arc(0, 0, r - 3, 0, 6.3);
        cx.stroke();
        cx.beginPath();
        cx.arc(0, 0, r * 0.6, 0, 6.3);
        cx.stroke();

        cx.rotate(b.a);
        cx.fillStyle = isLight ? "rgba(31,26,23,.85)" : "rgba(12,12,13,.85)";
        cx.font = isLight
          ? `800 ${(r * 0.46) | 0}px 'Big Shoulders Display',Impact,sans-serif`
          : `800 ${(r * 0.46) | 0}px 'Barlow Condensed',Impact,sans-serif`;
        cx.textAlign = "center";
        cx.textBaseline = "middle";
        for (let k = 0; k < 4; k++) {
          cx.fillText(String(b.w), 0, -r * 0.78);
          cx.rotate(1.5708);
        }
        cx.fillStyle = isLight ? "#1f1a17" : "#0c0c0d";
        cx.beginPath();
        cx.arc(0, 0, r * 0.14, 0, 6.3);
        cx.fill();
        cx.restore();
      }
    };

    const loop = (t: number) => {
      if (!running) return;
      const dt = Math.min(0.034, (t - last) / 1000 || 0.016);
      last = t;
      step(dt / 2);
      step(dt / 2);
      draw();
      const totalKg = bodies.reduce((sum, b) => sum + b.w, 0);
      if (totalKg !== lastKg || bodies.length !== lastCount) {
        lastKg = totalKg;
        lastCount = bodies.length;
        setFloorKg(totalKg);
        setFloorCount(bodies.length);
      }
      raf = requestAnimationFrame(loop);
    };

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          resize();
          if (!running) {
            running = true;
            last = performance.now();
            raf = requestAnimationFrame(loop);
          }
          if (!bodies.length && !rm && !autoRain) {
            autoRain = true;
            rain(7);
          }
        } else {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0.1 },
    );
    obs.observe(cv);

    const pos = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const r = cv.getBoundingClientRect();
      if (hit(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
    };
    const onPointerDown = (e: PointerEvent) => {
      const [x, y] = pos(e);
      const h = hit(x, y);
      down = { x, y, moved: false };
      if (h) {
        hold = h;
        h.tx = x;
        h.ty = y;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!down) return;
      const [x, y] = pos(e);
      if (hold) {
        hold.tx = x;
        hold.ty = y;
      }
      if (Math.hypot(x - down.x, y - down.y) > 8) down.moved = true;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!down) return;
      if (hold) {
        hold.vx = clamp(hold.vx, -1800, 1800);
        hold.vy = clamp(hold.vy, -1800, 1800);
        hold = null;
      } else if (!down.moved && e.type === "pointerup") {
        spawn(down.x);
      }
      down = null;
    };
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || !running) return;
      const m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
      if (m > 40 && Date.now() - lastShake > 800) {
        lastShake = Date.now();
        shake();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("devicemotion", onMotion);
    cv.addEventListener("touchstart", onTouchStart, { passive: false });
    cv.addEventListener("pointerdown", onPointerDown);
    cv.addEventListener("pointermove", onPointerMove);
    cv.addEventListener("pointerup", onPointerUp);
    cv.addEventListener("pointercancel", onPointerUp);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      obs.disconnect();
      rainTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener("resize", resize);
      window.removeEventListener("devicemotion", onMotion);
      cv.removeEventListener("touchstart", onTouchStart);
      cv.removeEventListener("pointerdown", onPointerDown);
      cv.removeEventListener("pointermove", onPointerMove);
      cv.removeEventListener("pointerup", onPointerUp);
      cv.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  // 3D rotating exercise ring (auto-spin + drag inertia)
  useEffect(() => {
    const host = rgwRef.current;
    const ring = rgRef.current;
    if (!host || !ring) return;

    const rm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    let rr = 0;
    let vrr = 0;
    let dragging = false;
    let lx = 0;
    let visible = false;
    let last = 0;
    let raf = 0;

    const cards = Array.from(ring.querySelectorAll<HTMLElement>(".rcd"));
    const updateCardVisibility = () => {
      for (let i = 0; i < cards.length; i++) {
        const deg = ((rr + i * 45) * Math.PI) / 180;
        const front = Math.cos(deg) > 0.15;
        cards[i].style.display = front ? "flex" : "none";
      }
    };
    updateCardVisibility();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lx = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      lx = e.clientX;
      rr += dx * 0.4;
      vrr = dx * 0.4 * 50;
      ring.style.setProperty("--rr", `${rr}deg`);
      updateCardVisibility();
    };
    const onUp = () => {
      dragging = false;
    };

    const tick = (t: number) => {
      if (!visible) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      if (!dragging) {
        rr += (vrr + (rm ? 0 : -14)) * dt;
        vrr *= Math.pow(0.05, dt);
        ring.style.setProperty("--rr", `${rr}deg`);
        updateCardVisibility();
      }
      raf = requestAnimationFrame(tick);
    };

    const obs = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        } else {
          cancelAnimationFrame(raf);
        }
      },
      { rootMargin: "120px" },
    );
    obs.observe(host);

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") onUp();
    };

    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerup", onUp);
    host.addEventListener("pointercancel", onUp);
    host.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointercancel", onUp);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const addSet = () => {
    setSets((prev) => {
      if (prev.length >= 8) return prev;
      const last = prev[prev.length - 1];
      const next = [...prev, [last[0], last[1]] as [number, number]];
      setChecksOn(next.length);
      return next;
    });
  };

  const addPlate = (w: number) => {
    setPlates((prev) => (prev.length >= 6 ? prev : [...prev, w]));
    window.setTimeout(() => {
      setBarBump(false);
      requestAnimationFrame(() => setBarBump(true));
    }, 420);
  };

  const plateSpec = getPlateSpec(theme);
  const totalBarKg = 20 + 2 * plates.reduce((sum, w) => sum + w, 0);
  const barMessage =
    totalBarKg <= 20 ? (
      "Empty bar. Load some plates."
    ) : totalBarKg < 60 ? (
      "Warm-up weight"
    ) : totalBarKg < 100 ? (
      "Working weight"
    ) : totalBarKg < 140 ? (
      "Heavy. Chalk up."
    ) : (
      <span className="inline-flex items-center gap-1.5">
        New PR territory <Flame className="h-[18px] w-[18px] shrink-0" aria-hidden />
      </span>
    );

  const liftValues = LIFT_DATA[lift];
  const minLift = Math.min(...liftValues) - 5;
  const maxLift = Math.max(...liftValues) + 5;
  const chartPoints = liftValues.map((v, i) => [30 + i * (540 / (liftValues.length - 1)), 230 - ((v - minLift) / (maxLift - minLift)) * 200] as const);
  const lineD = chartPoints.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const lastPt = chartPoints[chartPoints.length - 1];
  const towerMin = Math.min(...liftValues) - 12;
  const towerMax = Math.max(...liftValues);

  const sessionVolume = sets.reduce((sum, [w, r]) => sum + w * r, 0).toLocaleString("en-US");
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
            <a href="#load">Load the bar</a>
            <a href="#drop">Drop plates</a>
            <a href="#how">How it works</a>
            <a href="#lib">Library</a>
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
          <section className="sec" id="records" style={{ paddingBottom: 0 }}>
            <div className="rv">
              <div className="D eyb">Your records</div>
              <h2 className="D sh">
                The <em>PR wall.</em>
              </h2>
              <p className="sub">Every best set, auto-detected and kept for you. Flip a card to see how far it has come.</p>
            </div>
            <div className="wall rv">
              {PR_CARDS.map((card) => (
                <div
                  key={card.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={!!flipped[card.id]}
                  className={`fc${flipped[card.id] ? " flip" : ""}`}
                  aria-label={card.label}
                  onClick={() => setFlipped((f) => ({ ...f, [card.id]: !f[card.id] }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFlipped((f) => ({ ...f, [card.id]: !f[card.id] }));
                    }
                  }}
                >
                  <div className="fi">
                    <div className="ff">
                      <small className="D">Personal record</small>
                      <div className="D n">
                        {card.weight}
                        <span>{card.reps}</span>
                      </div>
                      <div>
                        <h3 className="D">{card.name}</h3>
                        <em className="D">Hover or tap to flip</em>
                      </div>
                    </div>
                    <div className="fb">
                      <small className="D">{card.name} · 12 weeks</small>
                      <div className="D g">{card.gain}</div>
                      <div className="bs" aria-hidden="true">
                        {card.bars.map((h, idx) => (
                          <i key={idx} style={{ height: `${h}%`, animationDelay: `${idx * 90}ms` }} />
                        ))}
                      </div>
                      <p>{card.est}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="stats rv" ref={statsRef} aria-label="Sample stats">
            <div className="st">
              <b className="D" data-n="12750">
                12,750
              </b>
              <span className="D">KG volume this month</span>
            </div>
            <div className="st">
              <b className="D" data-n="18">
                18
              </b>
              <span className="D">Session streak</span>
            </div>
            <div className="st">
              <b className="D" data-n="7">
                7
              </b>
              <span className="D">New records</span>
            </div>
            <div className="st">
              <b className="D" data-n="1.2" data-d="1" data-pre="−">
                −1.2
              </b>
              <span className="D">KG body weight</span>
            </div>
          </section>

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
                    {sets.map(([w, r], i) => (
                      <div key={i} className={`set${i >= 3 ? " new" : ""}`}>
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
                <div className="vol">
                  <span>Session volume</span>
                  <b>{sessionVolume} kg</b>
                </div>
                <button className="add" type="button" onClick={addSet}>
                  <Plus className="h-4 w-4 stroke-[2.6]" aria-hidden />
                  <span>Add set</span>
                </button>
              </div>
            </div>
          </section>

          <section className="sec" id="load">
            <div className="rv">
              <div className="D eyb">Try it</div>
              <h2 className="D sh">
                Load the <em>bar.</em>
              </h2>
              <p className="sub">Tap plates to load the barbell. Ironlog does this maths on every set you log, then charts it over time.</p>
            </div>
            <div className="bbw rv" ref={bbwRef}>
              <div className={`bbs${barBump ? " bump" : ""}`} ref={bbsRef} aria-hidden="true">
                <div className="shaft" />
                <div className="pls l">
                  {plates.map((w, i) => {
                    const [pw, ph, bg] = plateSpec[w];
                    return <i key={`${i}-${w}`} className="pl" title={`${w} kg`} style={{ width: `${pw}px`, height: `${ph}px`, background: bg }} />;
                  })}
                </div>
                <div className="mid" />
                <div className="pls">
                  {plates.map((w, i) => {
                    const [pw, ph, bg] = plateSpec[w];
                    return <i key={`${i}-${w}`} className="pl" title={`${w} kg`} style={{ width: `${pw}px`, height: `${ph}px`, background: bg }} />;
                  })}
                </div>
              </div>
              <div className="rd">
                <div>
                  <div className="D tot">
                    <span>{totalBarKg}</span> kg
                  </div>
                  <div id="msg" className={totalBarKg >= 140 ? "hot" : ""} aria-live="polite">
                    {barMessage}
                  </div>
                </div>
                <div className="pb" role="group" aria-label="Add plates">
                  {[2.5, 5, 10, 20, 25].map((w) => (
                    <button key={w} type="button" className={`b${w === 25 ? " p" : ""}`} onClick={() => addPlate(w)}>
                      +{w}
                    </button>
                  ))}
                  <button type="button" className="b" onClick={() => setPlates([])}>
                    Reset
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="sec" id="drop">
            <div className="rv">
              <div className="D eyb">Play</div>
              <h2 className="D sh">
                Drop the <em>plates.</em>
              </h2>
              <p className="sub">
                Tap the floor to drop a plate, grab one to throw it. On a phone, tilt to slide the pile and shake to launch it.
              </p>
            </div>
            <div className="cvw rv">
              <div className="cvh D">Tap · Drag · Tilt · Shake</div>
              <canvas id="cv" ref={cvRef} aria-hidden="true" />
            </div>
            <div className="rd">
              <div>
                <div className="D tot">
                  <span>{floorKg}</span> kg
                </div>
                <div className="pm">{floorCount ? `${floorCount} plates on the floor` : "Tap the floor to drop a plate"}</div>
              </div>
              <div className="pb">
                <button className="b p" type="button" onClick={() => physicsActionsRef.current?.spawn()}>
                  Drop plate
                </button>
                <button className="b" type="button" onClick={() => physicsActionsRef.current?.rain(10)}>
                  Rain 10
                </button>
                <button className="b" type="button" onClick={() => physicsActionsRef.current?.shake()}>
                  Shake
                </button>
                <button className="b" type="button" onClick={() => physicsActionsRef.current?.clear()}>
                  Clear
                </button>
                {isCoarse && (
                  <button className="b" type="button" onClick={() => permRef.current?.()}>
                    {tiltEnabled ? (
                      <>
                        Tilt on <Check className="h-4 w-4" aria-hidden />
                      </>
                    ) : (
                      "Enable tilt"
                    )}
                  </button>
                )}
              </div>
            </div>
          </section>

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

            <div className="cc rv" style={{ marginTop: 22 }}>
              <h3 className="D">3D strength towers · one per week</h3>
              <div className="tb" role="group" aria-label="Lift">
                {(["Bench", "Squat", "Deadlift"] as LiftKey[]).map((k) => (
                  <button key={k} type="button" aria-pressed={lift === k} onClick={() => setLift(k)}>
                    {k}
                  </button>
                ))}
              </div>
              <div className="tw" ref={twRef} aria-hidden="true">
                <div className="twr" ref={twrRef}>
                  <div className="flr" />
                  {liftValues.map((val, i) => {
                    const h = twVisible ? 18 + ((val - towerMin) / (towerMax - towerMin)) * 172 : 0;
                    return (
                      <div
                        key={i}
                        className="cb"
                        title={`Week ${i + 1}: ${val} kg`}
                        style={{ left: `${6 + i * 34}px`, transitionDelay: `${i * 70}ms`, "--h": `${h}px` } as React.CSSProperties}
                      >
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="free" style={{ margin: 0 }}>
                Drag to rotate · tilt your phone to look around
              </p>
            </div>
          </section>

          <section className="sec" id="lib" style={{ paddingBottom: 20 }}>
            <div className="rv">
              <div className="D eyb">Exercise library</div>
              <h2 className="D sh">
                48 lifts. <em>One ring.</em>
              </h2>
              <p className="sub">Search the full library inside the app, or add your own. Drag to spin the ring.</p>
            </div>
            <div className="rgw rv" ref={rgwRef}>
              <div className="il-ring" ref={rgRef} aria-label="Rotating ring of exercises">
                {RING_EXERCISES.map(([muscle, name, equipment], i) => (
                  <div key={name} className="rcd" style={{ "--i": i } as React.CSSProperties}>
                    <small className="D">{muscle}</small>
                    <h3 className="D">{name}</h3>
                    <span>{equipment}</span>
                  </div>
                ))}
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
