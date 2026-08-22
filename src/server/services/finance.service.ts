import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import { applyPayment, chargeStatus, round2 } from "@/lib/money";
import type {
  OpenCashRegisterInput,
  CloseCashRegisterInput,
  CreatePaymentInput,
  CreateChargeInput,
} from "@/server/validations/finance.schemas";

// ─── Métodos de Pago ────────────────────────────────────────────────────────

export async function listPaymentMethods(clinicId: string) {
  let methods = await prisma.paymentMethod.findMany({
    where: { clinicId, active: true },
    orderBy: { name: "asc" },
  });

  // Si no existen métodos, asegurar los básicos predeterminados
  if (methods.length === 0) {
    const defaults = ["Efectivo", "Tarjeta de Débito", "Tarjeta de Crédito", "Transferencia Bancaria"];
    for (const name of defaults) {
      await prisma.paymentMethod.upsert({
        where: { clinicId_name: { clinicId, name } },
        update: { active: true },
        create: { clinicId, name, active: true },
      });
    }
    methods = await prisma.paymentMethod.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
    });
  }

  return methods;
}

// ─── Caja Diaria (Cash Register) ────────────────────────────────────────────

export async function getTodayCashRegister(clinicId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const register = await prisma.cashRegister.findFirst({
    where: {
      clinicId,
      date: today,
    },
  });

  return register;
}

export async function openCashRegister(
  clinicId: string,
  userId: string,
  input: OpenCashRegisterInput,
  ctx: AuditContext,
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await prisma.cashRegister.findFirst({
    where: { clinicId, date: today },
  });

  if (existing && existing.status === "OPEN") {
    throw new AppError("La caja del día de hoy ya se encuentra abierta", {
      code: "ALREADY_OPEN",
      status: 400,
    });
  }

  const register = existing
    ? await prisma.cashRegister.update({
        where: { id: existing.id },
        data: {
          status: "OPEN",
          openingAmount: round2(input.openingAmount),
          openedAt: new Date(),
          closedAt: null,
          closingAmount: null,
          expectedAmount: null,
          openedById: userId,
          notes: input.notes?.trim() || null,
        },
      })
    : await prisma.cashRegister.create({
        data: {
          clinicId,
          date: today,
          status: "OPEN",
          openingAmount: round2(input.openingAmount),
          openedAt: new Date(),
          openedById: userId,
          notes: input.notes?.trim() || null,
        },
      });

  await audit(ctx, {
    action: "cash_register.open",
    entity: "CashRegister",
    entityId: register.id,
    after: { openingAmount: input.openingAmount },
  });

  return register;
}

export async function closeCashRegister(
  clinicId: string,
  userId: string,
  input: CloseCashRegisterInput,
  ctx: AuditContext,
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const register = await prisma.cashRegister.findFirst({
    where: { clinicId, date: today, status: "OPEN" },
  });

  if (!register) {
    throw new AppError("No hay una caja abierta para el día de hoy", {
      code: "NOT_OPEN",
      status: 400,
    });
  }

  // Calcular total recaudado en el día
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const payments = await prisma.payment.findMany({
    where: {
      clinicId,
      date: { gte: register.openedAt, lt: tomorrow },
    },
    include: { method: true },
  });

  const totalPayments = payments.reduce((acc, p) => acc + Number(p.amount), 0);
  const openingAmt = Number(register.openingAmount);
  const expectedAmount = round2(openingAmt + totalPayments);

  const updated = await prisma.cashRegister.update({
    where: { id: register.id },
    data: {
      status: "CLOSED",
      closedAt: new Date(),
      closingAmount: round2(input.closingAmount),
      expectedAmount: expectedAmount,
      closedById: userId,
      notes: input.notes?.trim() || register.notes,
    },
  });

  await audit(ctx, {
    action: "cash_register.close",
    entity: "CashRegister",
    entityId: register.id,
    before: { openingAmount: openingAmt, expectedAmount },
    after: { closingAmount: input.closingAmount },
  });

  return updated;
}

// ─── Pagos y Cobros (Payments) ──────────────────────────────────────────────

export async function listPayments(
  clinicId: string,
  filters?: {
    patientId?: string;
    startDate?: Date;
    endDate?: Date;
    methodId?: string;
  },
) {
  const where: Record<string, unknown> = { clinicId };
  if (filters?.patientId) where.patientId = filters.patientId;
  if (filters?.methodId) where.methodId = filters.methodId;
  if (filters?.startDate || filters?.endDate) {
    where.date = {
      ...(filters.startDate ? { gte: filters.startDate } : {}),
      ...(filters.endDate ? { lte: filters.endDate } : {}),
    };
  }

  return prisma.payment.findMany({
    where,
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true, documentNumber: true } },
      method: true,
      receivedBy: { select: { id: true, fullName: true } },
      allocations: {
        include: {
          charge: true,
        },
      },
    },
    orderBy: { date: "desc" },
    take: 100,
  });
}

export async function createPayment(
  clinicId: string,
  userId: string,
  input: CreatePaymentInput,
  ctx: AuditContext,
) {
  const amountNumber = round2(input.amount);
  if (amountNumber <= 0) {
    throw new AppError("El monto del pago debe ser mayor a 0", { code: "INVALID_AMOUNT", status: 400 });
  }

  return prisma.$transaction(async (tx) => {
    // 1. Obtener siguiente número correlativo de recibo por clínica
    const lastPayment = await tx.payment.findFirst({
      where: { clinicId },
      orderBy: { receiptNumber: "desc" },
      select: { receiptNumber: true },
    });
    const receiptNumber = (lastPayment?.receiptNumber ?? 0) + 1;

    // 2. Crear el pago
    const payment = await tx.payment.create({
      data: {
        clinicId,
        patientId: input.patientId,
        date: input.date ? new Date(input.date) : new Date(),
        amount: amountNumber,
        methodId: input.methodId,
        reference: input.reference?.trim() || null,
        observations: input.observations?.trim() || null,
        receiptNumber,
        receivedById: userId,
      },
      include: {
        patient: true,
        method: true,
        receivedBy: true,
      },
    });

    // 3. Si se especificó un cargo específico para imputar
    if (input.chargeId) {
      const charge = await tx.charge.findFirst({
        where: { id: input.chargeId, clinicId, patientId: input.patientId },
      });

      if (charge) {
        const currentPaid = Number(charge.paid);
        const currentTotal = Number(charge.total);
        const currentBalance = Number(charge.balance);

        const allocationAmount = Math.min(amountNumber, currentBalance);
        const newPaid = round2(currentPaid + allocationAmount);
        const newBalance = applyPayment(currentBalance, allocationAmount);
        const newStatus = chargeStatus(newPaid, currentTotal);

        await tx.paymentAllocation.create({
          data: {
            paymentId: payment.id,
            chargeId: charge.id,
            amount: allocationAmount,
          },
        });

        await tx.charge.update({
          where: { id: charge.id },
          data: {
            paid: newPaid,
            balance: newBalance,
            status: newStatus,
          },
        });
      }
    }

    await audit(ctx, {
      action: "payment.create",
      entity: "Payment",
      entityId: payment.id,
      after: { receiptNumber, amount: amountNumber, patientId: input.patientId },
    });

    return payment;
  });
}

// ─── Cargos (Charges) ───────────────────────────────────────────────────────

export async function listCharges(clinicId: string, patientId?: string) {
  return prisma.charge.findMany({
    where: {
      clinicId,
      ...(patientId ? { patientId } : {}),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      treatmentPlan: { select: { id: true, name: true } },
      treatmentItem: { select: { id: true, toothNumber: true, surface: true } },
      allocations: {
        include: {
          payment: { select: { id: true, receiptNumber: true, date: true, method: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createCharge(
  clinicId: string,
  userId: string,
  input: CreateChargeInput,
  ctx: AuditContext,
) {
  const gross = round2(input.amount);
  const discount = round2(input.discount || 0);
  const total = round2(Math.max(0, gross - discount));

  const charge = await prisma.charge.create({
    data: {
      clinicId,
      patientId: input.patientId,
      treatmentPlanId: input.treatmentPlanId || null,
      treatmentItemId: input.treatmentItemId || null,
      description: input.description.trim(),
      amount: gross,
      discount,
      total,
      paid: 0,
      balance: total,
      status: "PENDING",
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      createdById: userId,
    },
  });

  await audit(ctx, {
    action: "charge.create",
    entity: "Charge",
    entityId: charge.id,
    after: { total, patientId: input.patientId, description: input.description },
  });

  return charge;
}

// ─── Resumen Diario de Caja ────────────────────────────────────────────────

export async function getCashSummary(clinicId: string, targetDate = new Date()) {
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const register = await prisma.cashRegister.findFirst({
    where: { clinicId, date: startOfDay },
  });

  const payments = await prisma.payment.findMany({
    where: {
      clinicId,
      date: { gte: startOfDay, lte: endOfDay },
    },
    include: { method: true },
  });

  const totalCollected = payments.reduce((acc, p) => acc + Number(p.amount), 0);

  const byMethod: Record<string, { name: string; amount: number; count: number }> = {};
  for (const p of payments) {
    const mName = p.method.name;
    if (!byMethod[mName]) {
      byMethod[mName] = { name: mName, amount: 0, count: 0 };
    }
    byMethod[mName]!.amount += Number(p.amount);
    byMethod[mName]!.count += 1;
  }

  const openingAmount = register ? Number(register.openingAmount) : 0;
  const cashCollected = byMethod["Efectivo"]?.amount ?? 0;
  const expectedCashInBox = openingAmount + cashCollected;

  return {
    register: register
      ? {
          id: register.id,
          status: register.status,
          openingAmount,
          closingAmount: register.closingAmount ? Number(register.closingAmount) : null,
          expectedAmount: register.expectedAmount ? Number(register.expectedAmount) : null,
          openedAt: register.openedAt.toISOString(),
          closedAt: register.closedAt?.toISOString() ?? null,
          notes: register.notes,
        }
      : null,
    totalCollected: round2(totalCollected),
    cashCollected: round2(cashCollected),
    expectedCashInBox: round2(expectedCashInBox),
    transactionCount: payments.length,
    byMethod: Object.values(byMethod).map((bm) => ({
      name: bm.name,
      amount: round2(bm.amount),
      count: bm.count,
    })),
  };
}
