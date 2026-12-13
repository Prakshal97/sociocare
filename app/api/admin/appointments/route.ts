import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";
import { todayDateStr } from "@/lib/queue";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const scope = req.nextUrl.searchParams.get("scope") === "upcoming" ? "upcoming" : "today";

  if (scope === "upcoming") {
    const appointments = await prisma.appointment.findMany({
      where: { clinicId, scheduledAt: { gt: new Date() }, status: { not: "CANCELLED" } },
      orderBy: { scheduledAt: "asc" },
      take: 50,
    });
    return NextResponse.json({ appointments });
  }

  const dateParam = req.nextUrl.searchParams.get("date");
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayDateStr();
  const dayStart = new Date(`${date}T00:00:00`);
  const dayEnd = new Date(`${date}T23:59:59.999`);

  const appointments = await prisma.appointment.findMany({
    where: { clinicId, scheduledAt: { gte: dayStart, lte: dayEnd } },
    orderBy: { scheduledAt: "asc" },
  });
  return NextResponse.json({ date, appointments });
}

const bodySchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().min(7),
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  type: z.enum(["CONSULTATION", "FOLLOW_UP"]).default("CONSULTATION"),
  scheduledAt: z.string().min(1),
  notes: z.string().trim().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid appointment details" }, { status: 400 });
  }
  const { name, phone, age, gender, type, scheduledAt, notes } = parsed.data;
  const scheduledDate = new Date(scheduledAt);
  if (Number.isNaN(scheduledDate.getTime())) {
    return NextResponse.json({ error: "Invalid date/time" }, { status: 400 });
  }

  const appointment = await prisma.appointment.create({
    data: {
      clinicId,
      name,
      phone,
      age: age ?? null,
      gender: gender ?? null,
      type,
      notes: notes || null,
      scheduledAt: scheduledDate,
    },
  });

  return NextResponse.json({ appointment }, { status: 201 });
}
