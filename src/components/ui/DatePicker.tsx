"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { fmtDate, todayStr } from "@/lib/dates";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function parseIso(iso: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { y: year, m: month, d: day };
}

function toIso(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function DatePicker({
  id,
  name,
  value,
  defaultValue,
  onChange,
  required,
  className = "",
  ariaLabel,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState(() => defaultValue ?? "");
  const currentVal = (isControlled ? value : internalVal) ?? "";

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const headingId = useId();

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ y: number; m: number }>(() => {
    const p = parseIso(currentVal) ?? parseIso(todayStr())!;
    return { y: p.y, m: p.m };
  });
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ top: 0, left: 12 });

  useEffect(() => {
    if (isControlled) return;
    const form = triggerRef.current?.closest("form");
    if (!form) return;
    const onReset = () => setInternalVal(defaultValue ?? "");
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [isControlled, defaultValue]);

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popW = Math.min(296, window.innerWidth - 24);
    const popH = 342;
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    if (spaceBelow >= popH || spaceBelow >= spaceAbove) {
      setPos({ top: rect.bottom + 8, left });
    } else {
      setPos({ bottom: window.innerHeight - rect.top + 8, left });
    }
  }, []);

  const openPicker = () => {
    const p = parseIso(currentVal) ?? parseIso(todayStr())!;
    setView({ y: p.y, m: p.m });
    updatePos();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScrollOrResize = () => updatePos();

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, updatePos]);

  const selectDate = (iso: string) => {
    if (!isControlled) setInternalVal(iso);
    onChange?.(iso);
    setOpen(false);
  };

  const shiftMonth = (delta: number) => {
    setView((prev) => {
      let m = prev.m + delta;
      let y = prev.y;
      if (m < 0) {
        m = 11;
        y -= 1;
      } else if (m > 11) {
        m = 0;
        y += 1;
      }
      return { y, m };
    });
  };

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(view.y, view.m, 1));
    const offset = (first.getUTCDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    const prevMonthYear = view.m === 0 ? view.y - 1 : view.y;
    const prevMonthIdx = view.m === 0 ? 11 : view.m - 1;
    const prevDays = new Date(Date.UTC(prevMonthYear, prevMonthIdx + 1, 0)).getUTCDate();
    const nextMonthYear = view.m === 11 ? view.y + 1 : view.y;
    const nextMonthIdx = view.m === 11 ? 0 : view.m + 1;

    const out: { iso: string; day: number; outside: boolean }[] = [];
    for (let i = offset - 1; i >= 0; i--) {
      const d = prevDays - i;
      out.push({ iso: toIso(prevMonthYear, prevMonthIdx, d), day: d, outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({ iso: toIso(view.y, view.m, d), day: d, outside: false });
    }
    let nextDay = 1;
    while (out.length < 42) {
      out.push({ iso: toIso(nextMonthYear, nextMonthIdx, nextDay), day: nextDay, outside: true });
      nextDay += 1;
    }
    return out;
  }, [view]);

  const parsedSelected = parseIso(currentVal);
  const todayIso = open ? todayStr() : "";

  return (
    <>
      {name && <input type="hidden" name={name} value={currentVal} required={required} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={`input il-date-trigger ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
          <span className="truncate font-medium tabular-nums">
            {parsedSelected ? fmtDate(currentVal, true) : "Select date"}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          style={{ color: "var(--text-muted)" }}
          aria-hidden
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-modal="false"
            aria-labelledby={headingId}
            className="il-datepicker-pop"
            style={{
              left: pos.left,
              ...(pos.top !== undefined ? { top: pos.top } : { bottom: pos.bottom }),
            }}
          >
            <div className="il-dp-head">
              <span id={headingId} className="il-dp-month">
                {MONTH_NAMES[view.m]} {view.y}
              </span>
              <div className="il-dp-nav">
                <button
                  type="button"
                  className="il-dp-nav-btn"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="il-dp-nav-btn"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>

            <div className="il-dp-weekdays" aria-hidden="true">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="il-dp-weekday">
                  {wd}
                </div>
              ))}
            </div>

            <div className="il-dp-grid">
              {cells.map((c) => {
                const isSelected = c.iso === currentVal;
                const isToday = c.iso === todayIso;
                return (
                  <button
                    key={c.iso}
                    type="button"
                    onClick={() => selectDate(c.iso)}
                    aria-label={fmtDate(c.iso, true)}
                    aria-pressed={isSelected}
                    className={`il-dp-day${c.outside ? " outside" : ""}${isToday && !isSelected ? " is-today" : ""}${isSelected ? " selected" : ""}`}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>

            <div className="il-dp-foot">
              <button
                type="button"
                className="il-dp-today-btn"
                onClick={() => {
                  const t = todayStr();
                  const p = parseIso(t)!;
                  setView({ y: p.y, m: p.m });
                  selectDate(t);
                }}
              >
                Today
              </button>
              <span className="text-[11.5px] font-medium" style={{ color: "var(--text-muted)" }}>
                {parsedSelected ? fmtDate(currentVal, true) : "No date"}
              </span>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
