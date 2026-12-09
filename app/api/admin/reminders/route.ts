import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";
import { isWhatsAppConfiguredForClinic } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clinic = await prisma.clinic.findUnique({
    where: { id: session.clinicId },
    select: { whatsappPhoneNumberId: true },
  });

  // Completed visits, opted into WhatsApp, that haven't had a follow-up sent yet.
  const candidates = await prisma.ticket.findMany({
    where: {
      clinicId: session.clinicId,
      status: "COMPLETED",
      whatsappOptIn: true,
      messages: { none: { kind: "FOLLOW_UP", status: "SENT" } },
    },
    include: { queueDay: { select: { date: true } }, prescription: { select: { followUpDate: true } } },
    orderBy: { completedAt: "desc" },
    take: 100,
  });

  const pending = candidates.map((t) => ({
    ticketId: t.id,
    name: t.name,
    date: t.queueDay.date,
    completedAt: t.completedAt,
    followUpDate: t.prescription?.followUpDate ?? null,
  }));

  return NextResponse.json({
    configured: isWhatsAppConfiguredForClinic(clinic?.whatsappPhoneNumberId),
    pending,
  });
}
