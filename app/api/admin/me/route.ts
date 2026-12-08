import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const clinic = await prisma.clinic.findUnique({
    where: { id: session.clinicId },
    select: { name: true, slug: true, doctorName: true, logoDataUrl: true },
  });
  return NextResponse.json({
    role: session.role,
    clinicName: clinic?.name ?? null,
    clinicSlug: clinic?.slug ?? null,
    doctorName: clinic?.doctorName ?? null,
    logoDataUrl: clinic?.logoDataUrl ?? null,
  });
}
