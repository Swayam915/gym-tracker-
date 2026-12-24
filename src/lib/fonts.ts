import { Barlow_Condensed, Big_Shoulders } from "next/font/google";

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

export const DISPLAY_FONT_CLASS = `${bigShoulders.variable} ${barlow.variable}`;
