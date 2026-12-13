import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const days = Math.min(Number(req.nextUrl.searchParams.get("days")) || 14, 60);
  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - days);

  const [queueDays, firstVisit, appointments] = await Promise.all([
    prisma.queueDay.findMany({
      where: { clinicId },
      orderBy: { date: "desc" },
      take: days,
      include: {
        tickets: {
          select: { phone: true, createdAt: true, status: true, billing: { select: { amount: true, method: true } } },
        },
      },
    }),
    // First-ever visit timestamp per phone, scoped to this clinic's own
    // history, to tell new vs returning. Never computed across clinics —
    // two clinics sharing a patient's phone number must not affect each
    // other's new/returning counts.
    prisma.ticket.groupBy({
      by: ["phone"],
      where: { clinicId },
      _min: { createdAt: true },
    }),
    prisma.appointment.findMany({
      where: { clinicId, scheduledAt: { gte: rangeStart } },
      select: { status: true },
    }),
  ]);

  const firstVisitByPhone = new Map(firstVisit.map((f) => [f.phone, f._min.createdAt?.getTime()]));

  const report = queueDays
    .map((qd) => {
      let newCount = 0;
      let returningCount = 0;
      let noShowCount = 0;
      let cash = 0;
      let upi = 0;
      let pendingCount = 0;
      for (const t of qd.tickets) {
        if (t.status === "NO_SHOW") noShowCount++;
        const first = firstVisitByPhone.get(t.phone);
        if (first && first === t.createdAt.getTime()) newCount++;
        else returningCount++;
        if (t.billing) {
          if (t.billing.method === "CASH") cash += t.billing.amount;
          else upi += t.billing.amount;
        } else if (t.status === "COMPLETED") {
          pendingCount++;
        }
      }
      return {
        date: qd.date,
        total: qd.tickets.length,
        new: newCount,
        returning: returningCount,
        noShow: noShowCount,
        cash,
        upi,
        collection: cash + upi,
        pendingCount,
      };
    })
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  const appointmentSummary = {
    total: appointments.length,
    completed: appointments.filter((a) => a.status === "COMPLETED").length,
    noShow: appointments.filter((a) => a.status === "NO_SHOW").length,
  };

  return NextResponse.json({ report, appointmentSummary });
}
