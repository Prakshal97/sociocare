import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeNowServing, getOrCreateTodayQueueDay } from "@/lib/queue";
import { maskPhone, sessionFromHeaders } from "@/lib/session";
import { resolveJoinUrl } from "@/lib/qrCache";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const queueDay = await getOrCreateTodayQueueDay(clinicId);
  const rawTickets = await prisma.ticket.findMany({
    where: { queueDayId: queueDay.id, clinicId },
    orderBy: { number: "asc" },
    include: { billing: true, prescription: { select: { id: true } } },
  });
  const tickets = rawTickets.map((t) => ({
    ...t,
    phone: role === "DOCTOR" ? t.phone : maskPhone(t.phone),
  }));

  // The QR code image itself (several KB, static for the whole day) lives at
  // /api/admin/today/qr instead — this route is polled every few seconds by
  // the live dashboard, and re-sending a static image on every poll was most
  // of the payload for no reason.
  const joinUrl = resolveJoinUrl(req, queueDay.date, queueDay.token);

  const billingTotals = tickets.reduce(
    (acc, t) => {
      if (t.billing) {
        acc.total += t.billing.amount;
        if (t.billing.method === "CASH") acc.cash += t.billing.amount;
        else acc.upi += t.billing.amount;
      }
      return acc;
    },
    { total: 0, cash: 0, upi: 0 }
  );

  return NextResponse.json({
    date: queueDay.date,
    joinUrl,
    nowServing: computeNowServing(tickets),
    tickets,
    billingTotals,
  });
}
