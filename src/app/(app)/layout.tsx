import { Suspense } from "react";
import { AppShell } from "@/components/ui/AppShell";
import { Flash } from "@/components/ui/Flash";
import { requireUser } from "@/lib/auth/session";
import { routines } from "@/server/container";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const active = await routines.active(user.id);
  return (
    <AppShell user={{ name: user.name, email: user.email }} activePlanName={active?.name ?? null}>
      <Suspense><Flash /></Suspense>
      {children}
    </AppShell>
  );
}
