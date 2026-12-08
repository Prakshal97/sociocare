import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { regenerateClinicPassword } from "@/lib/clinicProvisioning";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const role = body?.role === "DOCTOR" || body?.role === "RECEPTION" ? body.role : null;

  if (!role) {
    return NextResponse.json({ error: "role must be DOCTOR or RECEPTION." }, { status: 400 });
  }

  const clinic = await prisma.clinic.findUnique({ where: { id } });
  if (!clinic) {
    return NextResponse.json({ error: "Clinic not found." }, { status: 404 });
  }

  const password = await regenerateClinicPassword(id, role);
  return NextResponse.json({ role, password });
}
