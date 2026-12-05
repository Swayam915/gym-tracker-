import { ZodError } from "zod";

export type ErrorCode = "VALIDATION" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT";
export class AppError extends Error {
  constructor(message: string, public code: ErrorCode = "VALIDATION") {
    super(message);
    this.name = "AppError";
  }
}

export type ActionResult<T = unknown> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

/** Wraps a server action body: expected errors become results; anything else (incl. redirect) is rethrown. */
export async function run<T>(fn: () => Promise<T>, message?: string): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn(), message };
  } catch (e) {
    if (e instanceof ZodError) {
      const i = e.issues[0];
      return { ok: false, error: i?.path.length && i.message === "Required" ? `${i.path.join(".")} is required` : i?.message ?? "Invalid input" };
    }
    if (e instanceof AppError) return { ok: false, error: e.message };
    throw e;
  }
}
