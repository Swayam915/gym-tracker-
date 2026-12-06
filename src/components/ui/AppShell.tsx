import Link from "next/link";
import { Dumbbell, LogOut } from "lucide-react";
import { logout } from "@/server/actions/auth.actions";
import { DesktopNav, MobileNav } from "./Nav";
import { ThemeToggle } from "./ThemeProvider";

export function AppShell({ user, children }: { user: { name: string; email: string }; children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-white/10 bg-ink-900 p-4 md:flex">
        <div className="mb-6 flex items-center justify-between px-2">
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold"><Dumbbell className="h-6 w-6 text-brass-400" aria-hidden /> Ironlog</Link>
          <ThemeToggle compact />
        </div>
        <DesktopNav />
        <div className="mt-auto border-t border-white/10 pt-4">
          <p className="truncate px-2 text-sm font-medium">{user.name}</p>
          <p className="truncate px-2 text-xs text-zinc-500">{user.email}</p>
          <form action={logout}><button className="btn btn-ghost mt-3 w-full"><LogOut className="h-4 w-4" aria-hidden /> Log out</button></form>
        </div>
      </aside>
      <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 md:pb-10">{children}</main>
      <MobileNav logout={logout} />
    </div>
  );
}
