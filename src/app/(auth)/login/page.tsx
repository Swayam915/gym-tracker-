import { Barlow_Condensed, Big_Shoulders } from "next/font/google";
import { LoginSheet } from "@/components/auth/LoginSheet";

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

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  return <LoginSheet fontClass={`${bigShoulders.variable} ${barlow.variable}`} initialError={err} />;
}
