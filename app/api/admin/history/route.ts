import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeNowServing } from "@/lib/queue";
import { maskPhone, sessionFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;

  const date = req.nextUrl.searchParams.get("date");
  if (!date) {
    return NextResponse.json({ error: "date query param is required" }, { status: 400 });
  }

  const queueDay = await prisma.queueDay.findUnique({ where: { clinicId_date: { clinicId, date } } });
  if (!queueDay) {
    return NextResponse.json({ date, nowServing: 0, tickets: [] });
  }

  const rawTickets = await prisma.ticket.findMany({
    where: { queueDayId: queueDay.id, clinicId },
    orderBy: { number: "asc" },
    include: { billing: true, prescription: { select: { id: true } } },
  });
  const tickets = rawTickets.map((t) => ({
    ...t,
    phone: role === "DOCTOR" ? t.phone : maskPhone(t.phone),
  }));

  return NextResponse.json({ date, nowServing: computeNowServing(rawTickets), tickets });
}
