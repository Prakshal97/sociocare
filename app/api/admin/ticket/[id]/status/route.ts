import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessageInBackground } from "@/lib/whatsapp";

const bodySchema = z.object({
  status: z.enum(["WAITING", "CHECKED_IN", "COMPLETED", "NO_SHOW"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const ticket = await prisma.ticket.update({ where: { id }, data }).catch(() => null);
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  if (status === "COMPLETED" && ticket.whatsappOptIn) {
    sendWhatsAppMessageInBackground(ticket, "REVIEW_REQUEST");
  }

  return NextResponse.json({ ok: true, ticket });
}
