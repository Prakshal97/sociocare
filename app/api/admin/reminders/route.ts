import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const isWhatsAppConfigured = Boolean(
  process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN
);

export async function GET() {
  // Completed visits, opted into WhatsApp, that haven't had a follow-up sent yet.
  const candidates = await prisma.ticket.findMany({
    where: {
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

  return NextResponse.json({ configured: isWhatsAppConfigured, pending });
}
