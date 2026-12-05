import Link from "next/link";
import { ActionForm, Field } from "@/components/forms/ActionForm";
import { login } from "@/server/actions/auth.actions";

export const metadata = { title: "Log in" };
export default function LoginPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Welcome back</h1>
      <ActionForm action={login} submitLabel="Log in" className="space-y-4" submitClassName="btn btn-primary w-full">
        <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" required autoComplete="email" className="input" /></Field>
        <Field label="Password" htmlFor="password"><input id="password" name="password" type="password" required autoComplete="current-password" className="input" /></Field>
      </ActionForm>
      <p className="muted mt-4">New here? <Link className="text-brass-300 underline" href="/signup">Create an account</Link></p>
    </>
  );
}
