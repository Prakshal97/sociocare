import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Public, unauthenticated — only ever returns the clinic's display name and
// logo (shown as "Sign in to <Clinic>" on its login page), never anything
// sensitive.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clinic = await prisma.clinic.findUnique({ where: { slug }, select: { name: true, logoDataUrl: true } });
  if (!clinic) {
    return NextResponse.json({ error: "Unknown clinic." }, { status: 404 });
  }
  return NextResponse.json({ name: clinic.name, logoDataUrl: clinic.logoDataUrl });
}
