import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";

const bodySchema = z.object({ phone: z.string().trim().min(5).max(20) });

export async function POST(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;
  if (role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can delete patient data." }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "A phone number is required." }, { status: 400 });
  }
  const { phone } = parsed.data;

  // Scoped by clinicId so an erasure request can never touch another
  // clinic's patient who happens to share this phone number.
  const tickets = await prisma.ticket.findMany({ where: { phone, clinicId }, select: { id: true } });
  const ticketIds = tickets.map((t) => t.id);

  await prisma.$transaction([
    prisma.whatsAppMessage.deleteMany({ where: { ticketId: { in: ticketIds }, clinicId } }),
    prisma.billing.deleteMany({ where: { ticketId: { in: ticketIds }, clinicId } }),
    prisma.prescription.deleteMany({ where: { ticketId: { in: ticketIds }, clinicId } }),
    prisma.ticket.deleteMany({ where: { id: { in: ticketIds }, clinicId } }),
  ]);

  await logAudit("DELETE_PATIENT_DATA", role, clinicId, `phone=${phone}, visits_deleted=${ticketIds.length}`);

  return NextResponse.json({ ok: true, deleted: ticketIds.length });
}
