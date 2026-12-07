import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { roleFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  const role = roleFromHeaders(req.headers);
  if (role !== "DOCTOR") {
    return NextResponse.json({ error: "Only the doctor login can view the privacy log." }, { status: 403 });
  }
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json({ logs });
}
