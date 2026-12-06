"use client";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ProgressPoint } from "@/lib/analytics";
import { useTheme } from "@/components/ui/ThemeProvider";

function useChartColors() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const line = isLight ? "#d9402b" : "#f5b642";
  const grid = isLight ? "rgba(31,26,23,0.1)" : "rgba(255,255,255,0.08)";
  const axis = isLight ? "#6a5f55" : "#8b95a3";
  const tip = {
    contentStyle: {
      background: isLight ? "#fffaf0" : "#1a212a",
      border: `1px solid ${isLight ? "rgba(31,26,23,0.15)" : "rgba(255,255,255,0.1)"}`,
      borderRadius: 12,
      color: isLight ? "#1f1a17" : "#f4f4f5",
    },
    labelStyle: { color: isLight ? "#6a5f55" : "#a1a1aa" },
  };
  return { line, grid, axis, tip, cursorFill: isLight ? "rgba(31,26,23,0.05)" : "rgba(255,255,255,0.05)" };
}
const short = (s: string) => (s.length === 10 ? s.slice(5) : s);

function Frame({ children, height = 240, label }: { children: React.ReactElement; height?: number; label: string }) {
  return <div role="img" aria-label={label} style={{ height }} className="w-full"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}
const NoData = () => <p className="muted py-10 text-center">Not enough data in this period yet.</p>;

export function WeightChart({ data, unit }: { data: { date: string; weight: number }[]; unit: string }) {
  const C = useChartColors();
  if (data.length < 2) return <NoData />;
  return (
    <Frame label="Body weight over time">
      <LineChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={short} stroke={C.axis} fontSize={12} minTickGap={24} />
        <YAxis domain={["dataMin - 1", "dataMax + 1"]} stroke={C.axis} fontSize={12} width={44} />
        <Tooltip {...C.tip} formatter={(v: number) => [`${v} ${unit}`, "Weight"]} />
        <Line type="monotone" dataKey="weight" stroke={C.line} strokeWidth={2.5} dot={{ r: 3, fill: C.line }} />
      </LineChart>
    </Frame>
  );
}

export function FrequencyChart({ byWeek, byMonth }: { byWeek: { label: string; workouts: number }[]; byMonth: { label: string; workouts: number }[] }) {
  const C = useChartColors();
  const [mode, setMode] = useState<"week" | "month">("week");
  const data = mode === "week" ? byWeek : byMonth;
  return (
    <div>
      <div className="mb-3 flex gap-2" role="group" aria-label="Group by">
        {(["week", "month"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`chip ${mode === m ? "chip-on" : ""}`}>By {m}</button>)}
      </div>
      {data.length === 0 ? <NoData /> : (
        <Frame label={`Workouts per ${mode}`}>
          <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <XAxis dataKey="label" tickFormatter={short} stroke={C.axis} fontSize={12} minTickGap={16} />
            <YAxis allowDecimals={false} stroke={C.axis} fontSize={12} />
            <Tooltip {...C.tip} cursor={{ fill: C.cursorFill }} formatter={(v: number) => [v, "Workouts"]} />
            <Bar dataKey="workouts" fill={C.line} radius={[6, 6, 0, 0]} />
          </BarChart>
        </Frame>
      )}
    </div>
  );
}

export function VolumeChart({ data, unit }: { data: { date: string; volume: number }[]; unit: string }) {
  const C = useChartColors();
  if (data.length < 2) return <NoData />;
  return (
    <Frame label="Training volume over time">
      <AreaChart data={data} margin={{ left: -4, right: 8, top: 8 }}>
        <defs><linearGradient id="vol" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.line} stopOpacity={0.4} /><stop offset="100%" stopColor={C.line} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={short} stroke={C.axis} fontSize={12} minTickGap={24} />
        <YAxis stroke={C.axis} fontSize={12} width={52} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))} />
        <Tooltip {...C.tip} formatter={(v: number) => [`${Math.round(v).toLocaleString()} ${unit}`, "Volume"]} />
        <Area type="monotone" dataKey="volume" stroke={C.line} strokeWidth={2} fill="url(#vol)" />
      </AreaChart>
    </Frame>
  );
}

const METRICS = { volume: "Volume", maxWeight: "Highest weight", maxReps: "Most reps" } as const;
export function ExerciseProgress({ series, unit }: { series: Record<string, ProgressPoint[]>; unit: string }) {
  const C = useChartColors();
  const names = Object.keys(series);
  const [name, setName] = useState(names[0] ?? "");
  const [metric, setMetric] = useState<keyof typeof METRICS>("volume");
  if (names.length === 0) return <NoData />;
  const data = series[name] ?? series[names[0]];
  return (
    <div>
      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <select aria-label="Exercise" className="input" value={name} onChange={(e) => setName(e.target.value)}>{names.map((x) => <option key={x}>{x}</option>)}</select>
        <div className="flex gap-2" role="group" aria-label="Metric">
          {(Object.keys(METRICS) as (keyof typeof METRICS)[]).map((m) => <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)} className={`chip ${metric === m ? "chip-on" : ""}`}>{METRICS[m]}</button>)}
        </div>
      </div>
      {data.length < 2 ? <p className="muted py-10 text-center">Log {name} at least twice to see progress.</p> : (
        <Frame label={`${name} ${METRICS[metric]} over time`}>
          <LineChart data={data} margin={{ left: -4, right: 8, top: 8 }}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <XAxis dataKey="date" tickFormatter={short} stroke={C.axis} fontSize={12} minTickGap={24} />
            <YAxis stroke={C.axis} fontSize={12} width={48} />
            <Tooltip {...C.tip} formatter={(v: number) => [`${Math.round(v * 10) / 10}${metric === "maxReps" ? " reps" : ` ${unit}`}`, METRICS[metric]]} />
            <Line type="monotone" dataKey={metric} stroke={C.line} strokeWidth={2.5} dot={{ r: 3, fill: C.line }} />
          </LineChart>
        </Frame>
      )}
    </div>
  );
}
