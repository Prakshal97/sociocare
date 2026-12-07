import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Login pages/API must stay reachable while logged out — this covers both
  // the bare /admin/login fallback and every clinic's /admin/login/[slug].
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/") || pathname === "/api/admin/login") {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Forward the verified clinic + role to route handlers/pages via request
  // headers, so they don't need to re-verify the cookie themselves — but
  // every one of them must still use clinicId to scope its queries.
  const headers = new Headers(req.headers);
  headers.set("x-session-role", session.role);
  headers.set("x-session-clinic-id", session.clinicId);
  return NextResponse.next({ request: { headers } });
}
