import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidSlug, provisionClinic } from "@/lib/clinicProvisioning";
import { todayDateStr } from "@/lib/queue";

export async function GET() {
  const clinics = await prisma.clinic.findMany({
    orderBy: { createdAt: "asc" },
    // Explicit select so the two bcrypt hashes are never pulled into memory
    // here in the first place, instead of relying on the response below
    // never being changed to include them.
    select: {
      id: true,
      slug: true,
      name: true,
      doctorName: true,
      isActive: true,
      createdAt: true,
      whatsappPhoneNumberId: true,
    },
  });
  const today = todayDateStr();

  const summaries = await Promise.all(
    clinics.map(async (clinic) => {
      const [todayTicketCount, totalTicketCount, todayBillings, lastTicket] = await Promise.all([
        prisma.ticket.count({ where: { clinicId: clinic.id, queueDay: { date: today } } }),
        prisma.ticket.count({ where: { clinicId: clinic.id } }),
        prisma.billing.aggregate({
          _sum: { amount: true },
          where: { clinicId: clinic.id, ticket: { queueDay: { date: today } } },
        }),
        prisma.ticket.findFirst({
          where: { clinicId: clinic.id },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        }),
      ]);

      return {
        id: clinic.id,
        slug: clinic.slug,
        name: clinic.name,
        doctorName: clinic.doctorName,
        isActive: clinic.isActive,
        createdAt: clinic.createdAt,
        whatsappPhoneNumberId: clinic.whatsappPhoneNumberId,
        todayPatients: todayTicketCount,
        totalPatients: totalTicketCount,
        todayRevenue: todayBillings._sum.amount || 0,
        lastActivityAt: lastTicket?.createdAt || null,
      };
    })
  );

  return NextResponse.json({ clinics: summaries });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const doctorName = typeof body?.doctorName === "string" ? body.doctorName.trim() : null;

  if (!slug || !isValidSlug(slug)) {
    return NextResponse.json(
      { error: "Slug must be lowercase letters, numbers, and hyphens only." },
      { status: 400 }
    );
  }
  if (!name) {
    return NextResponse.json({ error: "Clinic name is required." }, { status: 400 });
  }

  const existing = await prisma.clinic.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "A clinic with that slug already exists." }, { status: 409 });
  }

  const { clinic, doctorPassword, receptionPassword } = await provisionClinic(slug, name, doctorName);

  return NextResponse.json({
    clinic: { id: clinic.id, slug: clinic.slug, name: clinic.name },
    doctorPassword,
    receptionPassword,
  });
}
