import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/auth";

export type AuditAction =
  | "VIEW_PHONE"
  | "VIEW_PATIENT_HISTORY"
  | "VIEW_PRESCRIPTION"
  | "EXPORT_CSV"
  | "DELETE_PATIENT_DATA";

export async function logAudit(
  action: AuditAction,
  role: Role,
  clinicId: string,
  detail?: string
): Promise<void> {
  await prisma.auditLog.create({ data: { action, role, clinicId, detail } });
}
