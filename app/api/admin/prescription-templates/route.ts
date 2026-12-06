import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const medicineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  dosage: z.string().trim().max(60).optional().default(""),
  frequency: z.string().trim().max(60).optional().default(""),
  duration: z.string().trim().max(60).optional().default(""),
  instructions: z.string().trim().max(200).optional().default(""),
});

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  diagnosis: z.string().trim().max(500).optional(),
  medicines: z.array(medicineSchema).min(1).max(30),
});

export async function GET() {
  const templates = await prisma.prescriptionTemplate.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please name the template and add at least one medicine." }, { status: 400 });
  }
  const template = await prisma.prescriptionTemplate.create({ data: parsed.data });
  return NextResponse.json({ ok: true, template });
}
