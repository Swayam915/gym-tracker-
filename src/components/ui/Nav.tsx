"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, ClipboardList, Dumbbell, LayoutDashboard, PlayCircle, Sparkles } from "lucide-react";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workouts/new", label: "Workout", icon: Dumbbell },
  { href: "/routines", label: "Plans", icon: ClipboardList },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/ai-coach", label: "AI Coach", icon: Sparkles },
  { href: "/correct-form", label: "Correct Form", icon: PlayCircle },
] as const;

function useActive() {
  const p = usePathname();
  return (href: string) =>
    href === "/workouts/new"
      ? p === "/workouts" || p.startsWith("/workouts/")
      : p === href || p.startsWith(href + "/");
}

export function DesktopNav() {
  const active = useActive();
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-2.5 py-2">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const isOn = active(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isOn ? "page" : undefined}
            className={`il-nav-item ${isOn ? "active" : ""}`}
          >
            <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  const active = useActive();
  return (
    <nav aria-label="Main" className="il-bottom-nav">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const isOn = active(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isOn ? "page" : undefined}
            className={`il-bottom-nav-item ${isOn ? "active" : ""}`}
          >
            <Icon className="h-5 w-5" aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
