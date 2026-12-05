import Link from "next/link";
import { ActionForm, Field } from "@/components/forms/ActionForm";
import { signup } from "@/server/actions/auth.actions";

export const metadata = { title: "Sign up" };
export default function SignupPage() {
  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">Create your account</h1>
      <p className="muted mb-4">You'll get Push/Pull/Legs and Bro Split routines to start with.</p>
      <ActionForm action={signup} submitLabel="Create account" className="space-y-4" submitClassName="btn btn-primary w-full">
        <Field label="Name" htmlFor="name"><input id="name" name="name" required maxLength={60} autoComplete="name" className="input" /></Field>
        <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" required autoComplete="email" className="input" /></Field>
        <Field label="Password (8+ characters)" htmlFor="password"><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></Field>
      </ActionForm>
      <p className="muted mt-4">Already have an account? <Link className="text-brass-300 underline" href="/login">Log in</Link></p>
    </>
  );
}
