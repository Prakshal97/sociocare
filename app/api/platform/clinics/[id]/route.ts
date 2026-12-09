import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);

  const data: { isActive?: boolean; whatsappPhoneNumberId?: string | null } = {};
  if (typeof body?.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body?.whatsappPhoneNumberId === "string" || body?.whatsappPhoneNumberId === null) {
    data.whatsappPhoneNumberId = body.whatsappPhoneNumberId?.trim() || null;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "Nothing to update — provide isActive and/or whatsappPhoneNumberId." },
      { status: 400 }
    );
  }

  const clinic = await prisma.clinic.findUnique({ where: { id } });
  if (!clinic) {
    return NextResponse.json({ error: "Clinic not found." }, { status: 404 });
  }

  const updated = await prisma.clinic.update({ where: { id }, data });
  return NextResponse.json({
    clinic: { id: updated.id, isActive: updated.isActive, whatsappPhoneNumberId: updated.whatsappPhoneNumberId },
  });
}

// Permanent, irreversible delete — the caller must echo the clinic's exact
// slug as confirmation, since this wipes every record the clinic owns
// (tickets, billings, prescriptions, etc. all cascade via clinicId).
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const confirmSlug = typeof body?.confirmSlug === "string" ? body.confirmSlug.trim() : "";

  const clinic = await prisma.clinic.findUnique({ where: { id } });
  if (!clinic) {
    return NextResponse.json({ error: "Clinic not found." }, { status: 404 });
  }
  if (confirmSlug !== clinic.slug) {
    return NextResponse.json(
      { error: "Confirmation slug does not match. Nothing was deleted." },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.whatsAppMessage.deleteMany({ where: { clinicId: id } }),
    prisma.billing.deleteMany({ where: { clinicId: id } }),
    prisma.prescription.deleteMany({ where: { clinicId: id } }),
    prisma.prescriptionTemplate.deleteMany({ where: { clinicId: id } }),
    prisma.auditLog.deleteMany({ where: { clinicId: id } }),
    prisma.ticket.deleteMany({ where: { clinicId: id } }),
    prisma.queueDay.deleteMany({ where: { clinicId: id } }),
    prisma.clinic.delete({ where: { id } }),
  ]);

  return NextResponse.json({ ok: true });
}
