"use client";

import Link from "next/link";
import { ThemeToggle, useTheme } from "@/components/ui/ThemeProvider";
import "./login-sheet.css";

export function GoogleAuthButton() {
  return (
    <a
      className="ghost2"
      href="/api/auth/google"
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      Continue with Google
    </a>
  );
}

export function AuthSheetShell({
  fontClass,
  headline,
  accent,
  sheetTitle,
  sheetSubtitle,
  children,
}: {
  fontClass: string;
  headline: string;
  accent: string;
  sheetTitle: string;
  sheetSubtitle?: string;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const plates = [
    { w: "25", x: "4%", s: "130px", c: isLight ? "#d9402b" : "#f5b642", e: isLight ? "#9e2f1f" : "#dba02a", r: "-14deg", d: ".2s" },
    { w: "20", x: "34%", s: "112px", c: isLight ? "#0f766e" : "#dba02a", e: isLight ? "#0a524c" : "#c58f22", r: "20deg", d: ".45s" },
    { w: "10", x: "62%", s: "86px", c: "#f4f4f4", e: "#cfcfcf", r: "8deg", d: ".7s" },
    { w: "25", x: "70%", s: "130px", b: "0px", c: isLight ? "#d9402b" : "#f5b642", e: isLight ? "#9e2f1f" : "#dba02a", r: "30deg", d: ".95s" },
    { w: "5", x: "18%", s: "70px", b: "122px", c: "#9a9aa0", e: "#7c7c82", r: "-20deg", d: "1.2s" },
  ];

  return (
    <div className={`il-login-wrap ${fontClass}`}>
      <main className="ph">
        <div className="top">
          <div className="top-bar">
            <Link href="/" className="D logo">
              Iron<b>log</b>
            </Link>
            <ThemeToggle />
          </div>
          <h1 className="D">
            {headline}
            <br />
            <em>{accent}</em>
          </h1>
          <div aria-hidden="true">
            {plates.map((p, idx) => (
              <i
                key={idx}
                className="pf"
                data-w={p.w}
                style={
                  {
                    "--x": p.x,
                    "--s": p.s,
                    "--b": p.b ?? "0px",
                    "--c": p.c,
                    "--e": p.e,
                    "--r": p.r,
                    "--d": p.d,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>

        <section className="sheet">
          <h2 className="D">{sheetTitle}</h2>
          {sheetSubtitle && (
            <p style={{ color: "var(--mut)", fontSize: 14, marginTop: 4 }}>{sheetSubtitle}</p>
          )}
          {children}
        </section>
      </main>
    </div>
  );
}
