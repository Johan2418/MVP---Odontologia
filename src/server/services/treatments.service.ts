import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface CreateProcedureInput {
  code: string;
  name: string;
  category?: string;
  price: number;
  estimatedDurationMinutes?: number;
  description?: string;
}

export interface CreateTreatmentPlanInput {
  patientId: string;
  name: string;
  professionalId: string;
  diagnosisId?: string;
  observations?: string;
  items: Array<{
    procedureCatalogId?: string;
    customName?: string;
    toothNumber?: number;
    surface?: string;
    quantity?: number;
    unitPrice?: number;
    discount?: number;
    professionalId?: string;
    estimatedDurationMinutes?: number;
    notes?: string;
  }>;
}

// ─── Procedure Catalog ──────────────────────────────────────────────────────

export async function listProcedures(clinicId: string, search?: string) {
  const where: Record<string, unknown> = { clinicId, active: true };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { code: { contains: search, mode: "insensitive" } },
    ];
  }
  return prisma.procedureCatalog.findMany({
    where,
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
}

export async function getProcedure(clinicId: string, procedureId: string) {
  const p = await prisma.procedureCatalog.findFirst({ where: { id: procedureId, clinicId } });
  if (!p) throw new AppError("Procedimiento no encontrado", { code: "NOT_FOUND", status: 404 });
  return p;
}

export async function createProcedure(clinicId: string, input: CreateProcedureInput, ctx: AuditContext) {
  // Check code uniqueness
  const existing = await prisma.procedureCatalog.findFirst({ where: { clinicId, code: input.code } });
  if (existing) throw new AppError("Ya existe un procedimiento con ese código", { code: "DUPLICATE", status: 409 });

  const p = await prisma.procedureCatalog.create({
    data: {
      clinicId,
      code: input.code.trim(),
      name: input.name.trim(),
      category: input.category?.trim() || null,
      price: input.price,
      estimatedDurationMinutes: input.estimatedDurationMinutes || null,
      description: input.description?.trim() || null,
    },
  });

  await audit(ctx, { action: "procedure.create", entity: "ProcedureCatalog", entityId: p.id, after: { code: p.code, name: p.name } });
  return { id: p.id };
}

export async function updateProcedure(clinicId: string, procedureId: string, input: Partial<CreateProcedureInput>, ctx: AuditContext) {
  const existing = await prisma.procedureCatalog.findFirst({ where: { id: procedureId, clinicId } });
  if (!existing) throw new AppError("Procedimiento no encontrado", { code: "NOT_FOUND", status: 404 });

  if (input.code && input.code !== existing.code) {
    const dup = await prisma.procedureCatalog.findFirst({ where: { clinicId, code: input.code, id: { not: procedureId } } });
    if (dup) throw new AppError("Ya existe un procedimiento con ese código", { code: "DUPLICATE", status: 409 });
  }

  const p = await prisma.procedureCatalog.update({
    where: { id: procedureId },
    data: {
      ...(input.code !== undefined && { code: input.code.trim() }),
      ...(input.name !== undefined && { name: input.name.trim() }),
      ...(input.category !== undefined && { category: input.category?.trim() || null }),
      ...(input.price !== undefined && { price: input.price }),
      ...(input.estimatedDurationMinutes !== undefined && { estimatedDurationMinutes: input.estimatedDurationMinutes || null }),
      ...(input.description !== undefined && { description: input.description?.trim() || null }),
    },
  });

  await audit(ctx, { action: "procedure.update", entity: "ProcedureCatalog", entityId: p.id });
  return { id: p.id };
}

export async function deactivateProcedure(clinicId: string, procedureId: string, ctx: AuditContext) {
  const existing = await prisma.procedureCatalog.findFirst({ where: { id: procedureId, clinicId } });
  if (!existing) throw new AppError("Procedimiento no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.procedureCatalog.update({ where: { id: procedureId }, data: { active: false } });
  await audit(ctx, { action: "procedure.deactivate", entity: "ProcedureCatalog", entityId: procedureId });
}

// ─── Treatment Plans ────────────────────────────────────────────────────────

export async function listTreatmentPlans(clinicId: string, patientId?: string) {
  const where: Record<string, unknown> = { clinicId };
  if (patientId) where.patientId = patientId;

  return prisma.treatmentPlan.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true } },
      diagnosis: { select: { id: true, customName: true, diagnosis: { select: { name: true } } } },
      items: { orderBy: { sortOrder: "asc" } },
      _count: { select: { items: true } },
    },
  });
}

export async function getTreatmentPlan(clinicId: string, planId: string) {
  const plan = await prisma.treatmentPlan.findFirst({
    where: { id: planId, clinicId },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true, phone: true, email: true } },
      professional: { select: { id: true, firstName: true, lastName: true } },
      diagnosis: { include: { diagnosis: { select: { id: true, name: true, code: true } } } },
      items: {
        orderBy: { sortOrder: "asc" },
        include: {
          procedure: { select: { id: true, code: true, name: true } },
          professional: { select: { id: true, firstName: true, lastName: true } },
        },
      },
    },
  });
  if (!plan) throw new AppError("Plan de tratamiento no encontrado", { code: "NOT_FOUND", status: 404 });
  return plan;
}

export async function createTreatmentPlan(clinicId: string, input: CreateTreatmentPlanInput, ctx: AuditContext) {
  const patient = await prisma.patient.findFirst({ where: { id: input.patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  const prof = await prisma.professional.findFirst({ where: { id: input.professionalId, clinicId } });
  if (!prof) throw new AppError("Profesional no encontrado", { code: "NOT_FOUND", status: 404 });

  const plan = await prisma.$transaction(async (tx) => {
    const created = await tx.treatmentPlan.create({
      data: {
        clinicId,
        patientId: input.patientId,
        name: input.name.trim(),
        professionalId: input.professionalId,
        diagnosisId: input.diagnosisId || null,
        observations: input.observations?.trim() || null,
        createdById: ctx.userId,
      },
    });

    if (input.items.length > 0) {
      await tx.treatmentItem.createMany({
        data: input.items.map((item, i) => ({
          clinicId,
          planId: created.id,
          procedureCatalogId: item.procedureCatalogId || null,
          customName: item.customName?.trim() || null,
          toothNumber: item.toothNumber || null,
          surface: (item.surface as never) || null,
          quantity: item.quantity ?? 1,
          unitPrice: item.unitPrice ?? 0,
          discount: item.discount ?? 0,
          subtotal: ((item.unitPrice ?? 0) * (item.quantity ?? 1)) - (item.discount ?? 0),
          professionalId: item.professionalId || null,
          estimatedDurationMinutes: item.estimatedDurationMinutes || null,
          notes: item.notes?.trim() || null,
          sortOrder: i,
        })),
      });
    }

    return created;
  });

  await audit(ctx, { action: "treatment_plan.create", entity: "TreatmentPlan", entityId: plan.id, after: { patientId: input.patientId, itemCount: input.items.length } });
  return { id: plan.id };
}

export async function updateTreatmentPlanStatus(clinicId: string, planId: string, status: string, ctx: AuditContext) {
  const existing = await prisma.treatmentPlan.findFirst({ where: { id: planId, clinicId } });
  if (!existing) throw new AppError("Plan no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.treatmentPlan.update({
    where: { id: planId },
    data: { status: status as never },
  });

  await audit(ctx, { action: "treatment_plan.status", entity: "TreatmentPlan", entityId: planId, before: { status: existing.status }, after: { status } });
}

export async function updateTreatmentItemStatus(clinicId: string, itemId: string, status: string, ctx: AuditContext) {
  const existing = await prisma.treatmentItem.findFirst({ where: { id: itemId, clinicId } });
  if (!existing) throw new AppError("Ítem no encontrado", { code: "NOT_FOUND", status: 404 });

  const data: Record<string, unknown> = { status };
  if (status === "COMPLETED") data.completedAt = new Date();

  await prisma.treatmentItem.update({ where: { id: itemId }, data });
  await audit(ctx, { action: "treatment_item.status", entity: "TreatmentItem", entityId: itemId, after: { status } });
}

// ─── Budgets ────────────────────────────────────────────────────────────────

export async function listBudgets(clinicId: string, patientId?: string) {
  const where: Record<string, unknown> = { clinicId };
  if (patientId) where.patientId = patientId;

  return prisma.budget.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      items: true,
    },
  });
}

export async function getBudget(clinicId: string, budgetId: string) {
  const b = await prisma.budget.findFirst({
    where: { id: budgetId, clinicId },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      items: true,
    },
  });
  if (!b) throw new AppError("Presupuesto no encontrado", { code: "NOT_FOUND", status: 404 });
  return b;
}

export async function createBudget(clinicId: string, patientId: string, items: Array<{ procedureName: string; toothNumber?: number; quantity: number; unitPrice: number; discount?: number }>, ctx: AuditContext) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  // Get next correlativo
  const lastBudget = await prisma.budget.findFirst({ where: { clinicId }, orderBy: { number: "desc" }, select: { number: true } });
  const nextNumber = (lastBudget?.number ?? 0) + 1;

  const budget = await prisma.$transaction(async (tx) => {
    const subtotal = items.reduce((sum, i) => sum + (i.unitPrice * i.quantity) - (i.discount ?? 0), 0);

    const created = await tx.budget.create({
      data: {
        clinicId,
        patientId,
        number: nextNumber,
        subtotal,
        total: subtotal,
        createdById: ctx.userId,
      },
    });

    await tx.budgetItem.createMany({
      data: items.map((item) => ({
        budgetId: created.id,
        procedureName: item.procedureName,
        toothNumber: item.toothNumber || null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount ?? 0,
        subtotal: (item.unitPrice * item.quantity) - (item.discount ?? 0),
      })),
    });

    return created;
  });

  await audit(ctx, { action: "budget.create", entity: "Budget", entityId: budget.id, after: { patientId, number: nextNumber, total: budget.total.toString() } });
  return { id: budget.id, number: nextNumber };
}

export async function updateBudgetStatus(clinicId: string, budgetId: string, status: string, ctx: AuditContext) {
  const existing = await prisma.budget.findFirst({ where: { id: budgetId, clinicId } });
  if (!existing) throw new AppError("Presupuesto no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.budget.update({ where: { id: budgetId }, data: { status: status as never } });
  await audit(ctx, { action: "budget.status", entity: "Budget", entityId: budgetId, before: { status: existing.status }, after: { status } });
}
