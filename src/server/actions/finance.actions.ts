"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  openCashRegisterSchema,
  closeCashRegisterSchema,
  createPaymentSchema,
  createChargeSchema,
} from "@/server/validations/finance.schemas";
import {
  listPaymentMethods,
  openCashRegister,
  closeCashRegister,
  listPayments,
  createPayment,
  listCharges,
  createCharge,
  getCashSummary,
} from "@/server/services/finance.service";

export async function getCashSummaryAction(): Promise<ActionResult> {
  const user = await requirePermission("cashier", "view");
  try {
    const data = await getCashSummary(user.clinicId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function listPaymentMethodsAction(): Promise<ActionResult> {
  const user = await requirePermission("cashier", "view");
  try {
    const data = await listPaymentMethods(user.clinicId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function openCashRegisterAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("cashier", "manage");
  const meta = await getRequestMeta();
  const parsed = openCashRegisterSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await openCashRegister(user.clinicId, user.id, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Caja del día abierta con éxito") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function closeCashRegisterAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("cashier", "manage");
  const meta = await getRequestMeta();
  const parsed = closeCashRegisterSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await closeCashRegister(user.clinicId, user.id, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Caja del día cerrada con éxito") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function listPaymentsAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("cashier", "view");
  try {
    const data = await listPayments(user.clinicId, { patientId });
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createPaymentAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("cashier", "create");
  const meta = await getRequestMeta();
  const parsed = createPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createPayment(user.clinicId, user.id, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Cobro registrado exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function listChargesAction(patientId?: string): Promise<ActionResult> {
  const user = await requirePermission("cashier", "view");
  try {
    const data = await listCharges(user.clinicId, patientId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createChargeAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("cashier", "create");
  const meta = await getRequestMeta();
  const parsed = createChargeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createCharge(user.clinicId, user.id, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Cargo registrado exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
