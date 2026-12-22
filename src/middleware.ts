import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth/token";

const PROTECTED = ["/dashboard", "/workouts", "/weight", "/routines", "/exercises", "/correct-form", "/analytics", "/settings"];
const AUTH_PAGES = ["/login", "/signup"];
const PUBLIC = ["/", "/login", "/signup"]; // Landing page is public

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  
  // Allow public pages
  if (PUBLIC.includes(pathname)) return NextResponse.next();
  
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const authed = token ? !!(await verifyToken(token)) : false;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"));
  
  if (isProtected && !authed) return NextResponse.redirect(new URL("/login", req.url));
  if (AUTH_PAGES.includes(pathname) && authed) return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"] };
