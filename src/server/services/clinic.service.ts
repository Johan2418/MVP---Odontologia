import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import type { ClinicInfoInput, ScheduleInput } from "@/server/validations/clinic.schema";

export async function getClinic(clinicId: string) {
  const clinic = await prisma.clinic.findUnique({ where: { id: clinicId } });
  if (!clinic) throw new AppError("Clínica no encontrada", { code: "NOT_FOUND", status: 404 });
  return clinic;
}

export async function updateClinicInfo(
  clinicId: string,
  input: ClinicInfoInput,
  ctx: AuditContext,
): Promise<void> {
  const before = await prisma.clinic.findUnique({ where: { id: clinicId } });

  await prisma.clinic.update({
    where: { id: clinicId },
    data: {
      name: input.name.trim(),
      legalName: input.legalName || null,
      taxId: input.taxId || null,
      address: input.address || null,
      phone: input.phone || null,
      whatsapp: input.whatsapp || null,
      email: input.email || null,
      website: input.website || null,
    },
  });

  await audit(ctx, {
    action: "clinic.update",
    entity: "Clinic",
    entityId: clinicId,
    before: before
      ? { name: before.name, taxId: before.taxId, phone: before.phone, email: before.email }
      : undefined,
    after: { name: input.name, taxId: input.taxId, phone: input.phone, email: input.email },
  });
}

export async function getSchedule(clinicId: string): Promise<ScheduleInput> {
  const setting = await prisma.clinicSetting.findUnique({
    where: { clinicId_key: { clinicId, key: "schedule" } },
  });
  if (!setting?.value) {
    return { workDays: [1, 2, 3, 4, 5], openTime: "08:00", closeTime: "17:00" };
  }
  const value = setting.value as ScheduleInput;
  return {
    workDays: Array.isArray(value.workDays) ? value.workDays : [1, 2, 3, 4, 5],
    openTime: typeof value.openTime === "string" ? value.openTime : "08:00",
    closeTime: typeof value.closeTime === "string" ? value.closeTime : "17:00",
  };
}

export async function updateSchedule(
  clinicId: string,
  input: ScheduleInput,
  ctx: AuditContext,
): Promise<void> {
  await prisma.clinicSetting.upsert({
    where: { clinicId_key: { clinicId, key: "schedule" } },
    create: { clinicId, key: "schedule", value: input as unknown as object },
    update: { value: input as unknown as object },
  });

  await audit(ctx, {
    action: "clinic.update_schedule",
    entity: "Clinic",
    entityId: clinicId,
    after: input as unknown as Record<string, unknown>,
  });
}
