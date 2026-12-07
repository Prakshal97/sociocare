import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const session = sessionFromHeaders(req.headers);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can view the privacy log." }, { status: 403 });
  }
  const logs = await prisma.auditLog.findMany({
    where: { clinicId: session.clinicId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ logs });
}
