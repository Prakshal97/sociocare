import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { computeNowServing, getOrCreateTodayQueueDay } from "@/lib/queue";
import { maskPhone, roleFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const role = roleFromHeaders(req.headers);
  const queueDay = await getOrCreateTodayQueueDay();
  const rawTickets = await prisma.ticket.findMany({
    where: { queueDayId: queueDay.id },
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
  const qrDataUrl = await QRCode.toDataURL(joinUrl, { margin: 1, width: 320 });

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
