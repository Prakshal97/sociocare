import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";
import { sendAppointmentReminder } from "@/lib/whatsapp";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const { id } = await params;
  const appointment = await prisma.appointment.findFirst({
    where: { id, clinicId },
    include: { clinic: { select: { name: true, whatsappPhoneNumberId: true } } },
  });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  await sendAppointmentReminder(appointment, appointment.clinic);
  return NextResponse.json({ ok: true });
}
