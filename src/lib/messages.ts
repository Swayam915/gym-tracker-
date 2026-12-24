const ALLOWED_LOGIN_ERRORS = new Set([
  "Google sign-in is not configured",
  "Too many attempts. Try again shortly.",
  "Google sign-in was cancelled or could not be verified",
  "Google sign-in failed. Please try again.",
  "Your Google account email must be verified",
  "This email is already linked to a different Google account.",
]);

const ALLOWED_FLASH_MESSAGES = new Set([
  "Welcome! Your starter routines are ready",
  "Workout saved",
  "Workout updated",
  "Workout deleted",
  "Routine saved",
]);

export function sanitizeLoginError(err: string | undefined): string | undefined {
  if (!err) return undefined;
  return ALLOWED_LOGIN_ERRORS.has(err) ? err : undefined;
}

export function sanitizeFlashMessage(msg: string | null): string | null {
  if (!msg) return null;
  return ALLOWED_FLASH_MESSAGES.has(msg) ? msg : null;
}
