"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  createPrescriptionSchema,
  createClinicalOrderSchema,
  createConsentSchema,
} from "@/server/validations/document.schemas";
import {
  listPrescriptions,
  getPrescription,
  createPrescription,
  listClinicalOrders,
  createClinicalOrder,
  listInformedConsents,
  createInformedConsent,
  updateConsentStatus,
} from "@/server/services/documents.service";

// ─── Prescriptions ──────────────────────────────────────────────────────────

export async function listPrescriptionsAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("prescriptions", "view");
  try {
    const data = await listPrescriptions(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getPrescriptionAction(prescriptionId: string): Promise<ActionResult> {
  const user = await requirePermission("prescriptions", "view");
  try {
    const data = await getPrescription(user.clinicId, prescriptionId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createPrescriptionAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("prescriptions", "create");
  const meta = await getRequestMeta();
  const parsed = createPrescriptionSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createPrescription(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Receta médica creada exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Clinical Orders ────────────────────────────────────────────────────────

export async function listClinicalOrdersAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("documents", "view");
  try {
    const data = await listClinicalOrders(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createClinicalOrderAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("documents", "create");
  const meta = await getRequestMeta();
  const parsed = createClinicalOrderSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createClinicalOrder(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Orden clínica creada exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Informed Consents ──────────────────────────────────────────────────────

export async function listInformedConsentsAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("documents", "view");
  try {
    const data = await listInformedConsents(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createInformedConsentAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("documents", "create");
  const meta = await getRequestMeta();
  const parsed = createConsentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createInformedConsent(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Consentimiento informado registrado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateConsentStatusAction(
  consentId: string,
  status: "SIGNED" | "REJECTED" | "REVOKED",
): Promise<ActionResult> {
  const user = await requirePermission("documents", "update");
  const meta = await getRequestMeta();
  try {
    const result = await updateConsentStatus(user.clinicId, consentId, status, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Estado del consentimiento actualizado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
