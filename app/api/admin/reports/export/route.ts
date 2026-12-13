import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";
import { csvEscape } from "@/lib/csv";

// Downloads the same aggregate rows the Reports page shows (not per-patient
// detail — that's app/api/admin/export, for a single day).
export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;
  if (role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can export reports." }, { status: 403 });
  }

  const days = Math.min(Number(req.nextUrl.searchParams.get("days")) || 14, 60);

  const queueDays = await prisma.queueDay.findMany({
    where: { clinicId },
    orderBy: { date: "desc" },
    take: days,
    include: {
      tickets: {
        select: { phone: true, createdAt: true, status: true, billing: { select: { amount: true, method: true } } },
      },
    },
  });

  const firstVisit = await prisma.ticket.groupBy({
    by: ["phone"],
    where: { clinicId },
    _min: { createdAt: true },
  });
  const firstVisitByPhone = new Map(firstVisit.map((f) => [f.phone, f._min.createdAt?.getTime()]));

  const rows = queueDays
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
        newCount,
        returningCount,
        noShowCount,
        cash,
        upi,
        pendingCount,
      };
    })
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  const header = ["date", "total", "new", "returning", "no_show", "cash", "upi", "collection", "pending_payments"];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        csvEscape(r.date),
        String(r.total),
        String(r.newCount),
        String(r.returningCount),
        String(r.noShowCount),
        String(r.cash),
        String(r.upi),
        String(r.cash + r.upi),
        String(r.pendingCount),
      ].join(",")
    );
  }

  await logAudit("EXPORT_CSV", role, clinicId, `report range, days=${days}, rows=${rows.length}`);

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sociocare-report-${days}d.csv"`,
    },
  });
}
