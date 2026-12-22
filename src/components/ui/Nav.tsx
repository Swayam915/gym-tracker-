"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, CalendarRange, Dumbbell, LayoutDashboard, LogOut, MoreHorizontal, PlayCircle, Plus, Scale, Settings } from "lucide-react";
import { ThemeToggle } from "./ThemeProvider";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workouts/new", label: "Log workout", icon: Plus },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/weight", label: "Body weight", icon: Scale },
  { href: "/routines", label: "Routines", icon: CalendarRange },
  { href: "/exercises", label: "Exercises", icon: BookOpen },
  { href: "/correct-form", label: "Correct Form", icon: PlayCircle },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

function useActive() {
  const p = usePathname();
  return (href: string) => (href === "/workouts" ? p === "/workouts" || (p.startsWith("/workouts/") && p !== "/workouts/new") : p === href || p.startsWith(href + "/"));
}

export function DesktopNav() {
  const active = useActive();
  return (
    <nav aria-label="Main" className="space-y-1">
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
          className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${active(href) ? "bg-brass-400/15 text-brass-300" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"}`}>
          <Icon className="h-5 w-5" aria-hidden /> {label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNav({ logout }: { logout: () => Promise<void> }) {
  const active = useActive();
  const tab = (href: string, label: string, Icon: typeof Plus) => (
    <Link href={href} aria-current={active(href) ? "page" : undefined}
      className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${active(href) ? "text-brass-300" : "text-zinc-400"}`}>
      <Icon className="h-5 w-5" aria-hidden /> {label}
    </Link>
  );
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="flex items-center">
        {tab("/dashboard", "Home", LayoutDashboard)}
        {tab("/workouts", "History", Dumbbell)}
        <Link href="/workouts/new" aria-label="Log workout" className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-brass-400 text-ink-950 shadow-lg"><Plus className="h-7 w-7" aria-hidden /></Link>
        {tab("/weight", "Weight", Scale)}
        <details className="group relative flex flex-1">
          <summary className="flex min-h-[56px] w-full cursor-pointer list-none flex-col items-center justify-center gap-0.5 text-[11px] text-zinc-400 [&::-webkit-details-marker]:hidden">
            <MoreHorizontal className="h-5 w-5" aria-hidden /> More
          </summary>
          <div className="absolute bottom-16 right-2 w-52 rounded-2xl border border-white/10 bg-ink-800 p-2 shadow-xl">
            {ITEMS.filter((i) => ["/routines", "/exercises", "/correct-form", "/analytics", "/settings"].includes(i.href)).map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm hover:bg-white/5"><Icon className="h-5 w-5 text-zinc-400" aria-hidden /> {label}</Link>
            ))}
            <div className="my-1 border-t border-white/10 pt-1">
              <ThemeToggle className="w-full justify-start" />
            </div>
            <form action={logout}><button className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm text-red-300 hover:bg-white/5"><LogOut className="h-5 w-5" aria-hidden /> Log out</button></form>
          </div>
        </details>
      </div>
    </nav>
  );
}
