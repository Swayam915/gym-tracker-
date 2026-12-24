import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { ThemeProvider, type ThemeMode } from "@/components/ui/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ironlog – gym tracker", template: "%s · Ironlog" },
  description: "Log every set, track body weight, and see your progress.",
};
export const viewport: Viewport = { themeColor: "#0d0e11", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const raw = cookieStore.get("il_theme")?.value;
  const theme: ThemeMode = raw === "dark" ? "dark" : "light";

  return (
    <html lang="en" data-theme={theme}>
      <body className="min-h-screen font-sans">
        <ThemeProvider initialTheme={theme}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
