import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE, type Role } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const password = body?.password;

  if (typeof password !== "string" || !password) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  // ADMIN_PASSWORD is kept as an alias for the doctor password, so existing
  // deployments that only set ADMIN_PASSWORD keep working as full-access.
  const doctorPassword = process.env.DOCTOR_PASSWORD || process.env.ADMIN_PASSWORD;
  const receptionPassword = process.env.RECEPTION_PASSWORD;

  if (!doctorPassword) {
    return NextResponse.json(
      { error: "Server is missing DOCTOR_PASSWORD (or ADMIN_PASSWORD) configuration." },
      { status: 500 }
    );
  }

  let role: Role | null = null;
  if (password === doctorPassword) role = "DOCTOR";
  else if (receptionPassword && password === receptionPassword) role = "RECEPTION";

  if (!role) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const token = await createSessionToken(role);
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
