import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ironlog – gym tracker", template: "%s · Ironlog" },
  description: "Log every set, track body weight, and see your progress.",
};
export const viewport: Viewport = { themeColor: "#0b0e12", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
