import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { nextTicketNumber, todayDateStr } from "@/lib/queue";
import { sendWhatsAppMessageInBackground } from "@/lib/whatsapp";

const bodySchema = z.object({
  date: z.string(),
  token: z.string(),
  name: z.string().trim().min(1).max(100),
  age: z.coerce.number().int().min(0).max(130),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(15, "Enter a valid phone number")
    .regex(/^\+?\d{7,15}$/, "Phone number must contain only digits"),
  location: z.string().trim().max(200).optional(),
  previousVisitAt: z.string().trim().max(20).optional(),
  whatsappOptIn: z.coerce.boolean().optional(),
  consentGiven: z.coerce.boolean(),
});

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill in all fields correctly." }, { status: 400 });
  }
  const { date, token, name, age, gender, phone, location, previousVisitAt, whatsappOptIn, consentGiven } =
    parsed.data;

  if (!consentGiven) {
    return NextResponse.json(
      { error: "Please provide consent to store your details before continuing." },
      { status: 400 }
    );
  }

  if (date !== todayDateStr()) {
    return NextResponse.json(
      { error: "This QR code has expired. Please scan today's code at reception." },
      { status: 410 }
    );
  }

  // token is globally unique across every clinic on the platform, so this
  // lookup alone identifies both the queue day and its clinic — the patient
  // never needs to know or pass a clinic slug.
  const queueDay = await prisma.queueDay.findUnique({ where: { token }, include: { clinic: { select: { isActive: true } } } });
  if (!queueDay || queueDay.date !== date) {
    return NextResponse.json(
      { error: "This QR code is invalid. Please scan today's code at reception." },
      { status: 404 }
    );
  }
  if (!queueDay.clinic.isActive) {
    return NextResponse.json(
      { error: "This clinic isn't accepting check-ins right now. Please contact them directly." },
      { status: 403 }
    );
  }
  const clinicId = queueDay.clinicId;

  // If this patient already has a live ticket for today (matched on name + phone),
  // send them back to it instead of handing out a second number. A ticket the
  // admin marked No-show doesn't count, so re-registering after a no-show
  // gets a fresh number at the back of the queue.
  const existing = await prisma.ticket.findFirst({
    where: {
      queueDayId: queueDay.id,
      phone,
      name: { equals: name, mode: "insensitive" },
      status: { not: "NO_SHOW" },
    },
    orderBy: { number: "desc" },
  });
  if (existing) {
    return NextResponse.json({ ticketId: existing.id, number: existing.number });
  }

  const number = await nextTicketNumber(queueDay.id);
  const ticket = await prisma.ticket.create({
    data: {
      number,
      name,
      age,
      gender: gender || null,
      phone,
      location: location || null,
      previousVisitAt: previousVisitAt ? new Date(previousVisitAt) : null,
      whatsappOptIn: whatsappOptIn ?? false,
      consentGiven: true,
      queueDayId: queueDay.id,
      clinicId,
    },
    include: { clinic: { select: { name: true, whatsappPhoneNumberId: true } } },
  });

  if (ticket.whatsappOptIn) {
    sendWhatsAppMessageInBackground(ticket, "APPOINTMENT");
  }

  return NextResponse.json({ ticketId: ticket.id, number: ticket.number });
}
