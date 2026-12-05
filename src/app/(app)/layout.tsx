import { Suspense } from "react";
import { AppShell } from "@/components/ui/AppShell";
import { Flash } from "@/components/ui/Flash";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell user={user}>
      <Suspense><Flash /></Suspense>
      {children}
    </AppShell>
  );
}
