import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE, SESSION_TTL_MS, type Role } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const password = body?.password;

  if (!slug || typeof password !== "string" || !password) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const clinic = await prisma.clinic.findUnique({ where: { slug } });
  if (!clinic) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }
  if (!clinic.isActive) {
    return NextResponse.json({ error: "This clinic's access has been suspended." }, { status: 403 });
  }

  let role: Role | null = null;
  if (await bcrypt.compare(password, clinic.doctorPasswordHash)) role = "DOCTOR";
  else if (await bcrypt.compare(password, clinic.receptionPasswordHash)) role = "RECEPTION";

  if (!role) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const token = await createSessionToken(clinic.id, role);
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return res;
}
