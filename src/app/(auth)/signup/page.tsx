import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { ActionForm, Field } from "@/components/forms/ActionForm";
import { ThemeToggle } from "@/components/ui/ThemeProvider";
import { signup } from "@/server/actions/auth.actions";

export const metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Dumbbell className="h-6 w-6 text-brass-400" aria-hidden /> Ironlog
        </Link>
        <ThemeToggle />
      </div>
      <div className="card">
        <h1 className="mb-1 text-2xl font-bold">Create your account</h1>
        <p className="muted mb-4">You&apos;ll get Push/Pull/Legs and Bro Split routines to start with.</p>
        <ActionForm action={signup} submitLabel="Create account" className="space-y-4" submitClassName="btn btn-primary w-full">
          <Field label="Name" htmlFor="name">
            <input id="name" name="name" required maxLength={60} autoComplete="name" className="input" />
          </Field>
          <Field label="Email" htmlFor="email">
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </Field>
          <Field label="Password (8+ characters)" htmlFor="password">
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </Field>
        </ActionForm>
        <div className="my-4 flex items-center gap-3 text-xs uppercase tracking-wider text-zinc-400">
          <span className="h-px flex-1 bg-white/10" />
          <span>or</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <a href="/api/auth/google" className="btn btn-ghost w-full">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          Continue with Google
        </a>
        <p className="muted mt-4">
          Already have an account?{" "}
          <Link className="text-brass-300 underline" href="/login">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
