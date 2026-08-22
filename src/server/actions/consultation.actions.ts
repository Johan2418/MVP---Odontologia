"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  listConsultations,
  getConsultation,
  createConsultation,
  listEvolutions,
  getEvolution,
  createEvolution,
  closeEvolution,
  getLatestOdontogram,
  addOdontogramEntry,
  getConsultationFormData,
  type ConsultationFilters,
  type CreateConsultationInput,
  type CreateEvolutionInput,
  type OdontogramEntryInput,
} from "@/server/services/consultations.service";

// ─── Queries ────────────────────────────────────────────────────────────────

export async function listConsultationsAction(filters: ConsultationFilters = {}): Promise<ActionResult> {
  const user = await requirePermission("clinical", "view");
  try {
    const data = await listConsultations(user.clinicId, filters);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getConsultationAction(consultationId: string): Promise<ActionResult> {
  const user = await requirePermission("clinical", "view");
  try {
    const data = await getConsultation(user.clinicId, consultationId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getConsultationFormDataAction(): Promise<ActionResult> {
  const user = await requirePermission("clinical", "view");
  try {
    const data = await getConsultationFormData(user.clinicId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export async function createConsultationAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("clinical", "create");
  const meta = await getRequestMeta();

  const data = input as CreateConsultationInput;
  if (!data.patientId || !data.professionalId) {
    return fail("Faltan campos requeridos (paciente y profesional)");
  }

  try {
    const result = await createConsultation(user.clinicId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Consulta registrada correctamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Evolution ──────────────────────────────────────────────────────────────

export async function listEvolutionsAction(patientId: string): Promise<ActionResult> {
  const user = await requirePermission("clinical", "view");
  try {
    const data = await listEvolutions(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getEvolutionAction(evolutionId: string): Promise<ActionResult> {
  const user = await requirePermission("clinical", "view");
  try {
    const data = await getEvolution(user.clinicId, evolutionId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createEvolutionAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("clinical", "create");
  const meta = await getRequestMeta();

  const data = input as CreateEvolutionInput;
  if (!data.patientId || !data.professionalId) {
    return fail("Faltan campos requeridos");
  }

  try {
    const result = await createEvolution(user.clinicId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Evolución creada correctamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function closeEvolutionAction(evolutionId: string): Promise<ActionResult> {
  const user = await requirePermission("clinical", "update");
  const meta = await getRequestMeta();

  try {
    await closeEvolution(user.clinicId, evolutionId, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Evolución cerrada");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Odontogram ─────────────────────────────────────────────────────────────

export async function getOdontogramAction(patientId: string): Promise<ActionResult> {
  const user = await requirePermission("clinical", "view");
  try {
    const data = await getLatestOdontogram(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function addOdontogramEntryAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("clinical", "create");
  const meta = await getRequestMeta();

  const data = input as OdontogramEntryInput;
  if (!data.patientId || !data.toothNumber || !data.conditionId) {
    return fail("Faltan campos requeridos");
  }

  try {
    const result = await addOdontogramEntry(user.clinicId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Entrada registrada en odontograma") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
