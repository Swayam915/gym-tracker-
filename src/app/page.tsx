import type { Metadata } from "next";
import { Barlow_Condensed, Big_Shoulders } from "next/font/google";
import { LandingPage } from "@/components/landing/LandingPage";

const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-big-shoulders",
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-barlow",
});

export const metadata: Metadata = {
  title: "Ironlog – Load the bar. Log the lift.",
};

export default function Landing() {
  return <LandingPage fontClass={`${bigShoulders.variable} ${barlow.variable}`} />;
}
