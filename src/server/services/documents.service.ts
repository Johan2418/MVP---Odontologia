import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import type {
  CreatePrescriptionInput,
  CreateClinicalOrderInput,
  CreateConsentInput,
} from "@/server/validations/document.schemas";

// ─── Prescriptions ──────────────────────────────────────────────────────────

export async function listPrescriptions(clinicId: string, patientId?: string) {
  return prisma.prescription.findMany({
    where: {
      clinicId,
      ...(patientId ? { patientId } : {}),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true, documentNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true, registrationNumber: true } },
      items: true,
    },
    orderBy: { date: "desc" },
  });
}

export async function getPrescription(clinicId: string, prescriptionId: string) {
  const p = await prisma.prescription.findFirst({
    where: { id: prescriptionId, clinicId },
    include: {
      clinic: true,
      patient: true,
      professional: true,
      items: true,
    },
  });
  if (!p) throw new AppError("Receta no encontrada", { code: "NOT_FOUND", status: 404 });
  return p;
}

export async function createPrescription(
  clinicId: string,
  input: CreatePrescriptionInput,
  ctx: AuditContext,
) {
  const prescription = await prisma.prescription.create({
    data: {
      clinicId,
      patientId: input.patientId,
      professionalId: input.professionalId,
      date: input.date ? new Date(input.date) : new Date(),
      recommendations: input.recommendations?.trim() || null,
      warnings: input.warnings?.trim() || null,
      items: {
        create: input.items.map((item) => ({
          medicationName: item.medicationName.trim(),
          presentation: item.presentation?.trim() || null,
          concentration: item.concentration?.trim() || null,
          dose: item.dose?.trim() || null,
          frequency: item.frequency?.trim() || null,
          duration: item.duration?.trim() || null,
          route: item.route?.trim() || null,
          instructions: item.instructions?.trim() || null,
        })),
      },
    },
    include: {
      items: true,
      patient: { select: { firstName: true, lastName: true } },
    },
  });

  await audit(ctx, {
    action: "prescription.create",
    entity: "Prescription",
    entityId: prescription.id,
    after: { patientId: input.patientId, itemCount: input.items.length },
  });

  return prescription;
}

// ─── Clinical Orders ────────────────────────────────────────────────────────

export async function listClinicalOrders(clinicId: string, patientId?: string) {
  return prisma.clinicalOrder.findMany({
    where: {
      clinicId,
      ...(patientId ? { patientId } : {}),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { date: "desc" },
  });
}

export async function createClinicalOrder(
  clinicId: string,
  input: CreateClinicalOrderInput,
  ctx: AuditContext,
) {
  const order = await prisma.clinicalOrder.create({
    data: {
      clinicId,
      patientId: input.patientId,
      professionalId: input.professionalId,
      type: input.type,
      title: input.title.trim(),
      content: input.content?.trim() || null,
      notes: input.notes?.trim() || null,
      date: input.date ? new Date(input.date) : new Date(),
    },
    include: {
      patient: { select: { firstName: true, lastName: true } },
    },
  });

  await audit(ctx, {
    action: "clinical_order.create",
    entity: "ClinicalOrder",
    entityId: order.id,
    after: { patientId: input.patientId, type: input.type, title: input.title },
  });

  return order;
}

// ─── Informed Consents ──────────────────────────────────────────────────────

export async function listInformedConsents(clinicId: string, patientId?: string) {
  return prisma.informedConsent.findMany({
    where: {
      clinicId,
      ...(patientId ? { patientId } : {}),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true } },
      template: { select: { id: true, title: true } },
    },
    orderBy: { date: "desc" },
  });
}

export async function createInformedConsent(
  clinicId: string,
  input: CreateConsentInput,
  ctx: AuditContext,
) {
  const consent = await prisma.informedConsent.create({
    data: {
      clinicId,
      patientId: input.patientId,
      professionalId: input.professionalId,
      templateId: input.templateId || null,
      procedureName: input.procedureName.trim(),
      observations: input.observations?.trim() || null,
      status: "PENDING",
      createdById: ctx.userId ?? null,
    },
  });

  await audit(ctx, {
    action: "consent.create",
    entity: "InformedConsent",
    entityId: consent.id,
    after: { patientId: input.patientId, procedureName: input.procedureName },
  });

  return consent;
}

export async function updateConsentStatus(
  clinicId: string,
  consentId: string,
  status: "SIGNED" | "REJECTED" | "REVOKED",
  ctx: AuditContext,
) {
  const existing = await prisma.informedConsent.findFirst({
    where: { id: consentId, clinicId },
  });
  if (!existing) throw new AppError("Consentimiento no encontrado", { code: "NOT_FOUND", status: 404 });

  const updated = await prisma.informedConsent.update({
    where: { id: consentId },
    data: {
      status,
      signedAt: status === "SIGNED" ? new Date() : existing.signedAt,
    },
  });

  await audit(ctx, {
    action: `consent.${status.toLowerCase()}`,
    entity: "InformedConsent",
    entityId: consentId,
    before: { status: existing.status },
    after: { status },
  });

  return updated;
}
