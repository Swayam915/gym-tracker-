import { LoginSheet } from "@/components/auth/LoginSheet";
import { DISPLAY_FONT_CLASS } from "@/lib/fonts";
import { sanitizeLoginError } from "@/lib/messages";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  return <LoginSheet fontClass={DISPLAY_FONT_CLASS} initialError={sanitizeLoginError(err)} />;
}
