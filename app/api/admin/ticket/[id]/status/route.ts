import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessageInBackground } from "@/lib/whatsapp";
import { sessionFromHeaders } from "@/lib/session";

const bodySchema = z.object({
  status: z.enum(["WAITING", "CHECKED_IN", "COMPLETED", "NO_SHOW"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { clinicId } = session;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const { status } = parsed.data;

  const data: {
    status: typeof status;
    checkedInAt?: Date;
    completedAt?: Date;
  } = { status };
  if (status === "CHECKED_IN") data.checkedInAt = new Date();
  if (status === "COMPLETED") data.completedAt = new Date();

  // updateMany (not update) so an attempt to touch another clinic's ticket
  // id affects zero rows instead of throwing — then we re-read it scoped.
  const result = await prisma.ticket.updateMany({ where: { id, clinicId }, data });
  if (result.count === 0) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  const ticket = await prisma.ticket.findUniqueOrThrow({
    where: { id },
    include: { clinic: { select: { name: true, whatsappPhoneNumberId: true } } },
  });

  if (status === "COMPLETED" && ticket.whatsappOptIn) {
    sendWhatsAppMessageInBackground(ticket, "REVIEW_REQUEST");
  }

  return NextResponse.json({ ok: true, ticket });
}
