import { NextResponse } from "next/server";
import { PLATFORM_SESSION_COOKIE } from "@/lib/platformAuth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PLATFORM_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
