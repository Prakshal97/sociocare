import { NextRequest, NextResponse } from "next/server";
import { roleFromHeaders } from "@/lib/session";

export async function GET(req: NextRequest) {
  return NextResponse.json({ role: roleFromHeaders(req.headers) });
}
