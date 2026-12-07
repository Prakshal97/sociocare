import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;
  if (role !== "DOCTOR") {
    return NextResponse.json(
      { error: "Only the doctor login can export patient data." },
      { status: 403 }
    );
  }
  const date = req.nextUrl.searchParams.get("date");
  if (!date) {
    return NextResponse.json({ error: "date query param is required" }, { status: 400 });
  }

  const queueDay = await prisma.queueDay.findUnique({ where: { clinicId_date: { clinicId, date } } });
  const tickets = queueDay
    ? await prisma.ticket.findMany({
        where: { queueDayId: queueDay.id, clinicId },
        orderBy: { number: "asc" },
        include: { billing: true },
      })
    : [];

  const header = [
    "number",
    "name",
    "age",
    "phone",
    "location",
    "previous_visit",
    "whatsapp_opt_in",
    "status",
    "created_at",
    "checked_in_at",
    "completed_at",
    "billing_amount",
    "billing_method",
  ];
  const lines = [header.join(",")];
  for (const t of tickets) {
    lines.push(
      [
        String(t.number),
        csvEscape(t.name),
        String(t.age),
        csvEscape(t.phone),
        csvEscape(t.location || ""),
        t.previousVisitAt ? t.previousVisitAt.toISOString().slice(0, 10) : "",
        t.whatsappOptIn ? "yes" : "no",
        t.status,
        t.createdAt.toISOString(),
        t.checkedInAt ? t.checkedInAt.toISOString() : "",
        t.completedAt ? t.completedAt.toISOString() : "",
        t.billing ? String(t.billing.amount) : "",
        t.billing ? t.billing.method : "",
      ].join(",")
    );
  }
  const csv = lines.join("\n");

  await logAudit("EXPORT_CSV", role, clinicId, `date=${date}, rows=${tickets.length}`);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sociocare-${date}.csv"`,
    },
  });
}
