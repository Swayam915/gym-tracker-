import { Lock, User } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { changePassword, updateProfile } from "@/server/actions/settings.actions";
import { ActionForm, Field } from "@/components/forms/ActionForm";
import { PageHeader } from "@/components/ui/primitives";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { SettingsExtras } from "@/components/settings/SettingsExtras";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <div className="space-y-5">
      <PageHeader title="Settings" />
      <SettingsExtras />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="p"><h2 id="p" className="mb-3 flex items-center gap-2 font-semibold"><User className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Profile</h2>
          <ActionForm action={updateProfile} submitLabel="Save profile" className="space-y-4">
            <Field label="Name" htmlFor="name"><input id="name" name="name" required maxLength={60} defaultValue={user.name} className="input" /></Field>
            <div><p className="label">Email</p><p className="muted">{user.email}</p></div>
            <Field label="Weight unit" htmlFor="unit"><SelectDropdown id="unit" name="weightUnit" defaultValue={user.weightUnit} options={[{ value: "kg", label: "Kilograms (kg)" }, { value: "lb", label: "Pounds (lb)" }]} /></Field>
            <p className="muted">Changing the unit only changes labels. Existing numbers aren't converted.</p>
          </ActionForm></section>
        <section className="card" aria-labelledby="pw"><h2 id="pw" className="mb-3 flex items-center gap-2 font-semibold"><Lock className="h-4 w-4" style={{ color: "var(--accent)" }} aria-hidden /> Change password</h2>
          <ActionForm action={changePassword} submitLabel="Change password" resetOnSuccess className="space-y-4">
            <Field label="Current password" htmlFor="current"><input id="current" name="current" type="password" required autoComplete="current-password" className="input" /></Field>
            <Field label="New password (8+ characters)" htmlFor="next"><input id="next" name="next" type="password" required minLength={8} autoComplete="new-password" className="input" /></Field>
          </ActionForm></section>
      </div>
    </div>
  );
}
