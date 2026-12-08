import { NextRequest, NextResponse } from "next/server";
import { checkPlatformPassword, createPlatformSessionToken, PLATFORM_SESSION_COOKIE } from "@/lib/platformAuth";

const SESSION_TTL_SECONDS = 8 * 60 * 60;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const password = body?.password;

  if (typeof password !== "string" || !password || !checkPlatformPassword(password)) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const token = await createPlatformSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PLATFORM_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
