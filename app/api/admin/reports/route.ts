import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const days = Math.min(Number(req.nextUrl.searchParams.get("days")) || 14, 60);

  const queueDays = await prisma.queueDay.findMany({
    orderBy: { date: "desc" },
    take: days,
    include: { tickets: { select: { phone: true, createdAt: true, status: true } } },
  });

  // First-ever visit timestamp per phone, across all history, to tell new vs returning.
  const firstVisit = await prisma.ticket.groupBy({
    by: ["phone"],
    _min: { createdAt: true },
  });
  const firstVisitByPhone = new Map(firstVisit.map((f) => [f.phone, f._min.createdAt?.getTime()]));

  const report = queueDays
    .map((qd) => {
      let newCount = 0;
      let returningCount = 0;
      let noShowCount = 0;
      for (const t of qd.tickets) {
        if (t.status === "NO_SHOW") noShowCount++;
        const first = firstVisitByPhone.get(t.phone);
        if (first && first === t.createdAt.getTime()) newCount++;
        else returningCount++;
      }
      return {
        date: qd.date,
        total: qd.tickets.length,
        new: newCount,
        returning: returningCount,
        noShow: noShowCount,
      };
    })
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  return NextResponse.json({ report });
}
