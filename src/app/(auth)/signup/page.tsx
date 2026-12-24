import { SignupSheet } from "@/components/auth/SignupSheet";
import { DISPLAY_FONT_CLASS } from "@/lib/fonts";

export const metadata = { title: "Sign up" };

export default function SignupPage() {
  return <SignupSheet fontClass={DISPLAY_FONT_CLASS} />;
}
