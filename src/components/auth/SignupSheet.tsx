"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { signup } from "@/server/actions/auth.actions";
import type { ActionResult } from "@/lib/errors";
import { AuthSheetShell, GoogleAuthButton } from "./AuthSheetShell";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="go" type="submit" disabled={pending}>
      {pending ? "Creating account…" : "Create account"}
    </button>
  );
}

export function SignupSheet({ fontClass }: { fontClass: string }) {
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [state, formAction] = useFormState<ActionResult<unknown> | null, FormData>(
    async (_prev, fd) => (await signup(fd)) ?? null,
    null,
  );

  const errorMessage = clientError ?? (state && !state.ok ? state.error : null);

  return (
    <AuthSheetShell
      fontClass={fontClass}
      headline="Load the bar."
      accent="Start today."
      sheetTitle="Create account"
      sheetSubtitle="You'll get Push/Pull/Legs and Bro Split routines to start with."
    >
      <form
        action={formAction}
        onSubmit={(e) => {
          const fd = new FormData(e.currentTarget);
          const name = String(fd.get("name") ?? "").trim();
          const email = String(fd.get("email") ?? "").trim();
          const pw = String(fd.get("password") ?? "");
          if (!name) {
            e.preventDefault();
            setClientError("Enter your name");
            return;
          }
          if (!/^\S+@\S+\.\S+$/.test(email)) {
            e.preventDefault();
            setClientError("Enter a valid email address");
            return;
          }
          if (pw.length < 8) {
            e.preventDefault();
            setClientError("Password must be at least 8 characters");
            return;
          }
          setClientError(null);
        }}
        noValidate
      >
        <label htmlFor="name">Name</label>
        <input id="name" name="name" type="text" maxLength={60} autoComplete="name" required />

        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />

        <label htmlFor="password">Password (8+ characters)</label>
        <div className="pw">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <SubmitButton />
        <p className={`msg${errorMessage ? " err" : ""}`} role="status" aria-live="polite">
          {errorMessage ?? ""}
        </p>
      </form>

      <GoogleAuthButton />

      <p className="alt">Already have an account?</p>
      <Link className="ghost2" href="/login">
        Log in
      </Link>
    </AuthSheetShell>
  );
}
