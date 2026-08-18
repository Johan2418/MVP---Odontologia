import "server-only";

import { prisma } from "@/lib/prisma";

export interface AuditContext {
  clinicId: string;
  userId?: string | null;
  ip?: string;
  userAgent?: string;
}

export interface AuditEntry {
  action: string; // p. ej. "patient.create", "appointment.cancel"
  entity: string; // p. ej. "Patient", "Appointment"
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}

/**
 * Registra una acción importante en la bitácora de auditoría.
 * Los registros de auditoría no se modifican desde la interfaz común.
 */
export async function audit(ctx: AuditContext, entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        clinicId: ctx.clinicId,
        userId: ctx.userId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: entry.before === undefined ? undefined : (entry.before as object),
        after: entry.after === undefined ? undefined : (entry.after as object),
        ip: ctx.ip,
        userAgent: ctx.userAgent,
      },
    });
  } catch (error) {
    // La auditoría nunca debe interrumpir la operación principal.
    console.error("[audit] error registrando auditoría:", error);
  }
}
