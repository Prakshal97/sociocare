import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

const bodySchema = z.object({
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const result = await prisma.appointment.updateMany({
    where: { id, clinicId },
    data: { status: parsed.data.status },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const appointment = await prisma.appointment.findUniqueOrThrow({ where: { id } });
  return NextResponse.json({ appointment });
}
