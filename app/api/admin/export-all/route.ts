import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sessionFromHeaders } from "@/lib/session";
import { csvEscape } from "@/lib/csv";

// A clinic's full self-serve backup — every ticket it has ever recorded,
// not just one day (app/api/admin/export is per-day). Doctor-only, same as
// every other bulk patient-data export in this app.
export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role, clinicId } = session;
  if (role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can export all patient data." }, { status: 403 });
  }

  const tickets = await prisma.ticket.findMany({
    where: { clinicId },
    orderBy: { createdAt: "asc" },
    include: { queueDay: { select: { date: true } }, billing: true, prescription: { select: { id: true } } },
  });

  const header = [
    "date",
    "number",
    "name",
    "age",
    "gender",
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
    "has_prescription",
  ];
  const lines = [header.join(",")];
  for (const t of tickets) {
    lines.push(
      [
        csvEscape(t.queueDay.date),
        String(t.number),
        csvEscape(t.name),
        String(t.age),
        t.gender || "",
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
        t.prescription ? "yes" : "no",
      ].join(",")
    );
  }

  await logAudit("EXPORT_CSV", role, clinicId, `full clinic export, rows=${tickets.length}`);

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sociocare-full-export.csv"`,
    },
  });
}
