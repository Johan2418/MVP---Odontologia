"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  listProcedures,
  createProcedure,
  updateProcedure,
  deactivateProcedure,
  listTreatmentPlans,
  getTreatmentPlan,
  createTreatmentPlan,
  updateTreatmentPlanStatus,
  updateTreatmentItemStatus,
  listBudgets,
  getBudget,
  createBudget,
  updateBudgetStatus,
  type CreateProcedureInput,
  type CreateTreatmentPlanInput,
} from "@/server/services/treatments.service";

// ─── Procedures ─────────────────────────────────────────────────────────────

export async function listProceduresAction(search?: string): Promise<ActionResult> {
  const user = await requirePermission("treatments", "view");
  try {
    const data = await listProcedures(user.clinicId, search);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createProcedureAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("treatments", "create");
  const meta = await getRequestMeta();
  const data = input as CreateProcedureInput;
  if (!data.code || !data.name) return fail("Código y nombre son requeridos");
  try {
    const result = await createProcedure(user.clinicId, data, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(result, "Procedimiento creado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateProcedureAction(procedureId: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("treatments", "update");
  const meta = await getRequestMeta();
  try {
    const result = await updateProcedure(user.clinicId, procedureId, input as Partial<CreateProcedureInput>, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(result, "Procedimiento actualizado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function deactivateProcedureAction(procedureId: string): Promise<ActionResult> {
  const user = await requirePermission("treatments", "update");
  const meta = await getRequestMeta();
  try {
    await deactivateProcedure(user.clinicId, procedureId, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(undefined, "Procedimiento desactivado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Treatment Plans ────────────────────────────────────────────────────────

export async function listTreatmentPlansAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("treatments", "view");
  try {
    const data = await listTreatmentPlans(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getTreatmentPlanAction(planId: string): Promise<ActionResult> {
  const user = await requirePermission("treatments", "view");
  try {
    const data = await getTreatmentPlan(user.clinicId, planId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createTreatmentPlanAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("treatments", "create");
  const meta = await getRequestMeta();
  const data = input as CreateTreatmentPlanInput;
  if (!data.patientId || !data.professionalId || !data.name) return fail("Nombre, paciente y profesional son requeridos");
  try {
    const result = await createTreatmentPlan(user.clinicId, data, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(result, "Plan de tratamiento creado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateTreatmentPlanStatusAction(planId: string, status: string): Promise<ActionResult> {
  const user = await requirePermission("treatments", "update");
  const meta = await getRequestMeta();
  try {
    await updateTreatmentPlanStatus(user.clinicId, planId, status, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(undefined, "Estado actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateTreatmentItemStatusAction(itemId: string, status: string): Promise<ActionResult> {
  const user = await requirePermission("treatments", "update");
  const meta = await getRequestMeta();
  try {
    await updateTreatmentItemStatus(user.clinicId, itemId, status, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(undefined, "Estado del ítem actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Budgets ────────────────────────────────────────────────────────────────

export async function listBudgetsAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("budgets", "view");
  try {
    const data = await listBudgets(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getBudgetAction(budgetId: string): Promise<ActionResult> {
  const user = await requirePermission("budgets", "view");
  try {
    const data = await getBudget(user.clinicId, budgetId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createBudgetAction(patientId: string, items: Array<{ procedureName: string; toothNumber?: number; quantity: number; unitPrice: number; discount?: number }>): Promise<ActionResult> {
  const user = await requirePermission("budgets", "create");
  const meta = await getRequestMeta();
  try {
    const result = await createBudget(user.clinicId, patientId, items, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(result, "Presupuesto creado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateBudgetStatusAction(budgetId: string, status: string): Promise<ActionResult> {
  const user = await requirePermission("budgets", "update");
  const meta = await getRequestMeta();
  try {
    await updateBudgetStatus(user.clinicId, budgetId, status, { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
    return ok(undefined, "Estado actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
