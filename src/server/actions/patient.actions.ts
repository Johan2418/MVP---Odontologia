"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { patientSchema } from "@/server/validations/patient.schema";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  listPatients,
  getPatient,
  createPatient,
  updatePatient,
  softDeletePatient,
  addAllergy,
  removeAllergy,
  addMedication,
  removeMedication,
  updateMedicalHistory,
  updateHabits,
  updateOdontologicalHistory,
  getPatientTimeline,
  type PatientFilters,
} from "@/server/services/patients.service";

function zodErrors(error: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

export async function listPatientsAction(filters: PatientFilters = {}): Promise<ActionResult> {
  const user = await requirePermission("patients", "view");
  const result = await listPatients(user.clinicId, filters);
  return ok(result) as ActionResult;
}

export async function getPatientAction(patientId: string): Promise<ActionResult> {
  const user = await requirePermission("patients", "view");
  try {
    const patient = await getPatient(user.clinicId, patientId);
    return ok(patient) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createPatientAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("patients", "create");
  const meta = await getRequestMeta();

  const parsed = patientSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Datos inválidos", zodErrors(parsed.error));
  }

  try {
    const result = await createPatient(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Paciente creado correctamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updatePatientAction(patientId: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  const parsed = patientSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Datos inválidos", zodErrors(parsed.error));
  }

  try {
    const result = await updatePatient(user.clinicId, patientId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Paciente actualizado correctamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function deletePatientAction(patientId: string): Promise<ActionResult> {
  const user = await requirePermission("patients", "delete");
  const meta = await getRequestMeta();

  try {
    await softDeletePatient(user.clinicId, patientId, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Paciente eliminado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function addAllergyAction(
  patientId: string,
  data: { allergen: string; reaction?: string; severity?: string; observations?: string },
): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    const result = await addAllergy(user.clinicId, patientId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Alergia registrada") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function removeAllergyAction(allergyId: string): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    await removeAllergy(user.clinicId, allergyId, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Alergia eliminada");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function addMedicationAction(
  patientId: string,
  data: { name: string; dose?: string; frequency?: string; reason?: string; sinceDate?: Date; observations?: string },
): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    const result = await addMedication(user.clinicId, patientId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Medicamento registrado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function removeMedicationAction(medicationId: string): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    await removeMedication(user.clinicId, medicationId, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Medicamento eliminado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateMedicalHistoryAction(
  patientId: string,
  conditions: Array<{ conditionId: string; details?: string; sinceDate?: Date; active?: boolean }>,
): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    await updateMedicalHistory(user.clinicId, patientId, conditions, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Historial médico actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateHabitsAction(
  patientId: string,
  habits: Array<{ habitType: string; value?: string; observations?: string }>,
): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    await updateHabits(user.clinicId, patientId, habits, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Hábitos actualizados");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateOdontologicalHistoryAction(
  patientId: string,
  data: {
    previousTreatments?: string;
    extractions?: string;
    orthodontics?: string;
    implants?: string;
    endodontics?: string;
    prosthetics?: string;
    surgeries?: string;
    negativeExperiences?: string;
    notes?: string;
  },
): Promise<ActionResult> {
  const user = await requirePermission("patients", "update");
  const meta = await getRequestMeta();

  try {
    await updateOdontologicalHistory(user.clinicId, patientId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Historial odontológico actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getPatientTimelineAction(patientId: string): Promise<ActionResult> {
  const user = await requirePermission("patients", "view");

  try {
    const timeline = await getPatientTimeline(user.clinicId, patientId);
    return ok(timeline) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
