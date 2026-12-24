"use client";

import Link from "next/link";
import { Dumbbell, LogOut, Settings } from "lucide-react";
import { logout } from "@/server/actions/auth.actions";
import { DesktopNav, MobileNav } from "./Nav";
import { ThemeToggle } from "./ThemeProvider";

export function AppShell({
  user,
  activePlanName,
  children,
}: {
  user: { name: string; email: string };
  activePlanName?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="il-app-root">
      {/* Mobile Header */}
      <header className="il-mobile-header">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-[18px] font-extrabold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          <span className="flex items-center" style={{ color: "var(--accent)" }}>
            <Dumbbell className="h-5 w-5" aria-hidden />
          </span>
          <span>Ironlog</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link href="/settings" className="il-icon-btn" title="Settings & Data" aria-label="Settings and Data">
            <Settings className="h-[17px] w-[17px]" aria-hidden />
          </Link>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="il-sidebar">
        <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-5">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-[17.5px] font-extrabold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            <span className="flex items-center" style={{ color: "var(--accent)" }}>
              <Dumbbell className="h-5 w-5" aria-hidden />
            </span>
            <span>Ironlog</span>
          </Link>
          <ThemeToggle />
        </div>

        <DesktopNav />

        <div className="p-3.5" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-bold" style={{ color: "var(--text-primary)" }}>
                {user.name}
              </div>
              <div className="truncate text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                {activePlanName ? `${activePlanName} Active` : user.email}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Link
                href="/settings"
                className="il-icon-btn"
                style={{ width: 32, height: 32 }}
                title="Settings & Data"
                aria-label="Settings and Data"
              >
                <Settings className="h-[15px] w-[15px]" aria-hidden />
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="il-icon-btn"
                  style={{ width: 32, height: 32 }}
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="h-[15px] w-[15px]" aria-hidden />
                </button>
              </form>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main id="main" className="il-main">
        <div className="il-container">{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <MobileNav />
    </div>
  );
}
