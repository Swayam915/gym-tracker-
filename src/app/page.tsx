import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { DISPLAY_FONT_CLASS } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Ironlog – Load the bar. Log the lift.",
};

export default function Landing() {
  return <LandingPage fontClass={DISPLAY_FONT_CLASS} />;
}
