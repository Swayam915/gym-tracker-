"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { login } from "@/server/actions/auth.actions";
import type { ActionResult } from "@/lib/errors";
import { AuthSheetShell, GoogleAuthButton } from "./AuthSheetShell";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="go" type="submit" disabled={pending}>
      {pending ? "Logging in…" : "Log in"}
    </button>
  );
}

export function LoginSheet({ fontClass, initialError }: { fontClass: string; initialError?: string }) {
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(initialError ?? null);
  const [state, formAction] = useFormState<ActionResult<unknown> | null, FormData>(
    async (_prev, fd) => (await login(fd)) ?? null,
    null,
  );

  const errorMessage = clientError ?? (state && !state.ok ? state.error : null);

  return (
    <AuthSheetShell fontClass={fontClass} headline="Welcome back." accent="Let's lift." sheetTitle="Log in">
      <form
        action={formAction}
        onSubmit={(e) => {
          const fd = new FormData(e.currentTarget);
          const email = String(fd.get("email") ?? "").trim();
          const pw = String(fd.get("password") ?? "");
          if (!/^\S+@\S+\.\S+$/.test(email)) {
            e.preventDefault();
            setClientError("Enter a valid email address");
            return;
          }
          if (!pw) {
            e.preventDefault();
            setClientError("Enter your password");
            return;
          }
          setClientError(null);
        }}
        noValidate
      >
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />

        <label htmlFor="password">Password</label>
        <div className="pw">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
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

      <p className="alt">New here?</p>
      <Link className="ghost2" href="/signup">
        Create an account
      </Link>
    </AuthSheetShell>
  );
}
