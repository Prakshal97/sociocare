import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { computeNowServing, getOrCreateTodayQueueDay } from "@/lib/queue";
import { maskPhone, sessionFromHeaders } from "@/lib/session";

// The join QR code is static for an entire queue day, but this route is
// polled every few seconds by the live dashboard — regenerating the PNG on
// every poll was pure wasted CPU. Cache it per queueDay so it's computed once.
const qrCache = new Map<string, string>();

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

  // Prefer forwarded headers: a reverse proxy/tunnel (e.g. cloudflared) often
  // rewrites the Host header to the local origin, which would otherwise bake
  // an unreachable address (like localhost:3000) into the QR code.
  const forwardedHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const forwardedProto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  const origin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : req.nextUrl.origin;

  const joinUrl = new URL(`/join/${queueDay.date}/${queueDay.token}`, origin).toString();
  let qrDataUrl = qrCache.get(queueDay.id);
  if (!qrDataUrl) {
    qrDataUrl = await QRCode.toDataURL(joinUrl, { margin: 1, width: 320 });
    qrCache.set(queueDay.id, qrDataUrl);
  }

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
    qrDataUrl,
    nowServing: computeNowServing(tickets),
    tickets,
    billingTotals,
  });
}
