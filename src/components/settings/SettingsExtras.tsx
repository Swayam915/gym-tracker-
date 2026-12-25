"use client";

import Link from "next/link";
import { BarChart3, BookOpen, Dumbbell, LogOut, Scale, Sparkles } from "lucide-react";
import { logout } from "@/server/actions/auth.actions";
import { ThemeToggle } from "@/components/ui/ThemeProvider";

export function SettingsExtras() {
  return (
    <section className="card" aria-labelledby="shortcuts-settings">
      <h2 id="shortcuts-settings" className="mb-3 font-semibold">
        Training Pages &amp; Account
      </h2>
      <div className="flex flex-wrap gap-2">
        <Link href="/workouts" className="btn btn-secondary btn-sm">
          <Dumbbell className="h-3.5 w-3.5" aria-hidden /> Workouts History
        </Link>
        <Link href="/weight" className="btn btn-secondary btn-sm">
          <Scale className="h-3.5 w-3.5" aria-hidden /> Body Weight Log
        </Link>
        <Link href="/exercises" className="btn btn-secondary btn-sm">
          <BookOpen className="h-3.5 w-3.5" aria-hidden /> Exercise Library
        </Link>
        <Link href="/analytics" className="btn btn-secondary btn-sm">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden /> Full Analytics
        </Link>
        <Link href="/ai-coach" className="btn btn-secondary btn-sm">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> AI Coach
        </Link>
        <ThemeToggle />
        <form action={logout}>
          <button type="submit" className="btn btn-danger btn-sm">
            <LogOut className="h-3.5 w-3.5" aria-hidden /> Log out
          </button>
        </form>
      </div>
    </section>
  );
}
