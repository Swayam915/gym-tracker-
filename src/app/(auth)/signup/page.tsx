import { Barlow_Condensed, Big_Shoulders } from "next/font/google";
import { SignupSheet } from "@/components/auth/SignupSheet";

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

export const metadata = { title: "Sign up" };

export default function SignupPage() {
  return <SignupSheet fontClass={`${bigShoulders.variable} ${barlow.variable}`} />;
}
