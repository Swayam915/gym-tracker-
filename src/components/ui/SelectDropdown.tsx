"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

interface SelectOption {
  value: string;
  label: string;
}

export function SelectDropdown({
  id,
  name,
  value,
  defaultValue,
  onChange,
  options,
  placeholder = "Select...",
  className = "",
  ariaLabel,
  mutedWhenEmpty = false,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (val: string) => void;
  options: readonly (string | SelectOption)[];
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  mutedWhenEmpty?: boolean;
}) {
  const normalized: SelectOption[] = useMemo(
    () => options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)),
    [options],
  );

  const isControlled = value !== undefined;
  const fallbackVal = defaultValue ?? normalized[0]?.value ?? "";
  const [internalVal, setInternalVal] = useState(fallbackVal);
  const currentVal = (isControlled ? value : internalVal) ?? "";

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number }>({
    top: 0,
    left: 12,
    width: 240,
  });

  useEffect(() => {
    if (isControlled) return;
    const form = triggerRef.current?.closest("form");
    if (!form) return;
    const onReset = () => setInternalVal(fallbackVal);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [isControlled, fallbackVal]);

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 210), window.innerWidth - 24);
    const maxH = Math.min(312, normalized.length * 40 + 16);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    if (spaceBelow >= maxH || spaceBelow >= spaceAbove) {
      setPos({ top: rect.bottom + 6, left, width });
    } else {
      setPos({ bottom: window.innerHeight - rect.top + 6, left, width });
    }
  }, [normalized.length]);

  const openMenu = () => {
    const idx = Math.max(
      0,
      normalized.findIndex((o) => o.value === currentVal),
    );
    setActiveIdx(idx);
    updatePos();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const activeEl = popRef.current?.querySelector<HTMLElement>("[data-selected='true']");
    activeEl?.scrollIntoView({ block: "nearest" });

    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(normalized.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const chosen = normalized[activeIdx];
        if (chosen) {
          if (!isControlled) setInternalVal(chosen.value);
          onChange?.(chosen.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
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
  }, [open, activeIdx, normalized, isControlled, onChange, updatePos]);

  const choose = (val: string) => {
    if (!isControlled) setInternalVal(val);
    onChange?.(val);
    setOpen(false);
  };

  const selectedOption = normalized.find((o) => o.value === currentVal);
  const isMuted = !selectedOption || (mutedWhenEmpty && selectedOption.value === "");

  return (
    <>
      {name && <input type="hidden" name={name} value={currentVal} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={`input il-select-trigger ${className}`}
      >
        <span className="truncate font-medium" style={{ color: isMuted ? "var(--text-muted)" : "var(--text-primary)" }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          style={{ color: open ? "var(--accent)" : "var(--text-muted)" }}
          aria-hidden
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            id={listId}
            role="listbox"
            className="il-select-pop"
            style={{
              left: pos.left,
              width: pos.width,
              ...(pos.top !== undefined ? { top: pos.top } : { bottom: pos.bottom }),
            }}
          >
            <div className="il-select-scroll">
              {normalized.map((opt, idx) => {
                const isSelected = opt.value === currentVal;
                const isFocused = idx === activeIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-selected={isSelected ? "true" : undefined}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => choose(opt.value)}
                    className={`il-select-item${isSelected ? " active" : ""}${isFocused && !isSelected ? " hovered" : ""}`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
