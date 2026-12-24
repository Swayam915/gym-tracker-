"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DurationBucket, ProgressPoint } from "@/lib/analytics";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { useTheme } from "@/components/ui/ThemeProvider";

function useChartColors() {
  const { theme } = useTheme();
  return useMemo(() => {
    if (theme === "dark") {
      return {
        line: "#f5a623",
        accent2: "#fb7185",
        grid: "#2c313d",
        axis: "#7f8694",
        cursorFill: "rgba(255,255,255,0.05)",
        tip: {
          contentStyle: {
            background: "#21242d",
            border: "1px solid #404758",
            borderRadius: 12,
            color: "#f5f6f9",
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.58)",
          },
          labelStyle: { color: "#a6acb8" },
        },
      };
    }
    return {
      line: "#d9402b",
      accent2: "#0f766e",
      grid: "rgba(31,26,23,0.1)",
      axis: "#6a5f55",
      cursorFill: "rgba(31,26,23,0.05)",
      tip: {
        contentStyle: {
          background: "#fffaf0",
          border: "1px solid rgba(31,26,23,0.15)",
          borderRadius: 12,
          color: "#1f1a17",
        },
        labelStyle: { color: "#6a5f55" },
      },
    };
  }, [theme]);
}

const short = (s: string) => (s.length === 10 ? s.slice(5) : s);

function Frame({ children, height = 190, label }: { children: React.ReactElement; height?: number; label: string }) {
  return (
    <div role="img" aria-label={label} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

const NoData = () => (
  <p className="py-10 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
    Not enough data in this period yet.
  </p>
);

export function WeightChart({ data, unit }: { data: { date: string; weight: number }[]; unit: string }) {
  const C = useChartColors();
  if (data.length < 2) return <NoData />;
  return (
    <Frame label="Body weight over time">
      <AreaChart data={data} margin={{ left: -6, right: 10, top: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="bwAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.line} stopOpacity={0.34} />
            <stop offset="65%" stopColor={C.accent2} stopOpacity={0.08} />
            <stop offset="100%" stopColor={C.accent2} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={short} stroke={C.axis} fontSize={11} minTickGap={24} />
        <YAxis domain={["dataMin - 1", "dataMax + 1"]} stroke={C.axis} fontSize={11} width={44} />
        <Tooltip {...C.tip} formatter={(v: number) => [`${v} ${unit}`, "Weight"]} />
        <Area
          type="monotone"
          dataKey="weight"
          stroke={C.line}
          strokeWidth={2.4}
          fill="url(#bwAreaGrad)"
          dot={{ r: 3.2, fill: C.line, strokeWidth: 0 }}
        />
      </AreaChart>
    </Frame>
  );
}

export function WeeklyActivityBarChart({ data }: { data: { label: string; workouts: number }[] }) {
  const C = useChartColors();
  if (data.length === 0) return <NoData />;
  const normalized = data.map((d) => ({ ...d, workouts: d.workouts > 0 ? 1 : 0 }));
  return (
    <Frame label="Weekly workout activity">
      <BarChart data={normalized} margin={{ left: -14, right: 10, top: 10, bottom: 0 }}>
        <defs>
          <linearGradient id="weeklyBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.line} />
            <stop offset="100%" stopColor={C.accent2} stopOpacity={0.85} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="label" stroke={C.axis} fontSize={11} />
        <YAxis allowDecimals={false} stroke={C.axis} fontSize={11} domain={[0, 1]} ticks={[0, 1]} />
        <Tooltip {...C.tip} cursor={{ fill: C.cursorFill }} formatter={(v: number) => [v >= 1 ? "1 workout" : "No workout", "Logged"]} />
        <Bar dataKey="workouts" fill="url(#weeklyBarGrad)" radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </Frame>
  );
}

export function SessionDurationChart({ buckets, timedSessions }: { buckets: DurationBucket[]; timedSessions: number }) {
  const C = useChartColors();
  if (timedSessions === 0) {
    return (
      <p className="py-10 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
        Log workout duration (1–120 mins) to see your average session time.
      </p>
    );
  }
  return (
    <div>
      <Frame height={214} label="Average time per session distribution up to 2 hours">
        <BarChart data={buckets} layout="vertical" margin={{ left: 4, right: 20, top: 6, bottom: 2 }}>
          <CartesianGrid stroke={C.grid} horizontal={false} />
          <XAxis type="number" allowDecimals={false} stroke={C.axis} fontSize={11} domain={[0, "dataMax + 1"]} />
          <YAxis
            type="category"
            dataKey="label"
            stroke={C.axis}
            width={148}
            interval={0}
            tickLine={false}
            tick={(props: { x?: number | string; y?: number | string; payload?: { value?: string } }) => (
              <text
                x={Number(props.x ?? 0) - 4}
                y={Number(props.y ?? 0)}
                dy={4}
                textAnchor="end"
                fill={C.axis}
                fontSize={11.5}
              >
                {props.payload?.value ?? ""}
              </text>
            )}
          />
          <Tooltip
            {...C.tip}
            cursor={{ fill: C.cursorFill }}
            formatter={(v: number, _name, item) => [
              `${v} session${v === 1 ? "" : "s"} (${item?.payload?.sharePct ?? 0}%)`,
              item?.payload?.isAvgBucket ? "Average zone" : "Sessions",
            ]}
          />
          <Bar dataKey="sessions" radius={[0, 6, 6, 0]} maxBarSize={20}>
            {buckets.map((b) => (
              <Cell
                key={b.key}
                fill={b.isAvgBucket ? C.line : C.accent2}
                fillOpacity={b.sessions === 0 ? 0.2 : b.isAvgBucket ? 1 : 0.82}
              />
            ))}
          </Bar>
        </BarChart>
      </Frame>
      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[12px]" style={{ color: "var(--text-secondary)" }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: C.line }} aria-hidden />
          <span>Average session bracket</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: C.accent2, opacity: 0.82 }} aria-hidden />
          <span>Other brackets (≤ 2 hrs max)</span>
        </span>
      </div>
    </div>
  );
}

export function FrequencyChart({ byWeek, byMonth }: { byWeek: { label: string; workouts: number }[]; byMonth: { label: string; workouts: number }[] }) {
  const C = useChartColors();
  const [mode, setMode] = useState<"week" | "month">("week");
  const data = mode === "week" ? byWeek : byMonth;
  return (
    <div>
      <div className="mb-3 flex gap-2" role="group" aria-label="Group by">
        {(["week", "month"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`chip ${mode === m ? "chip-on" : ""}`}>
            By {m}
          </button>
        ))}
      </div>
      {data.length === 0 ? (
        <NoData />
      ) : (
        <Frame label={`Workouts per ${mode}`}>
          <BarChart data={data} margin={{ left: -14, right: 10, top: 8, bottom: 0 }}>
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
        <defs>
          <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.line} stopOpacity={0.4} />
            <stop offset="100%" stopColor={C.line} stopOpacity={0} />
          </linearGradient>
        </defs>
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
  const activeName = series[name] ? name : names[0];
  const data = series[activeName];
  return (
    <div>
      <div className="mb-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-[270px] sm:shrink-0">
          <SelectDropdown ariaLabel="Exercise" value={activeName} onChange={setName} options={names} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Metric">
          {(Object.keys(METRICS) as (keyof typeof METRICS)[]).map((m) => (
            <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)} className={`chip ${metric === m ? "chip-on" : ""}`}>
              {METRICS[m]}
            </button>
          ))}
        </div>
      </div>
      {data.length < 2 ? (
        <p className="muted py-10 text-center">Log {activeName} at least twice to see progress.</p>
      ) : (
        <Frame label={`${activeName} ${METRICS[metric]} over time`}>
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
