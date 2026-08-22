import { z } from "zod";

export const openCashRegisterSchema = z.object({
  openingAmount: z.number().min(0, "El monto inicial no puede ser negativo"),
  notes: z.string().optional().nullable(),
});

export const closeCashRegisterSchema = z.object({
  closingAmount: z.number().min(0, "El monto de cierre no puede ser negativo"),
  notes: z.string().optional().nullable(),
});

export const createPaymentSchema = z.object({
  patientId: z.string().min(1, "Paciente requerido"),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  methodId: z.string().min(1, "Método de pago requerido"),
  reference: z.string().optional().nullable(),
  observations: z.string().optional().nullable(),
  chargeId: z.string().optional().nullable(),
  date: z.string().optional(),
});

export const createChargeSchema = z.object({
  patientId: z.string().min(1, "Paciente requerido"),
  treatmentPlanId: z.string().optional().nullable(),
  treatmentItemId: z.string().optional().nullable(),
  description: z.string().min(1, "Descripción requerida"),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  discount: z.number().min(0).default(0),
  dueDate: z.string().optional().nullable(),
});

export type OpenCashRegisterInput = z.infer<typeof openCashRegisterSchema>;
export type CloseCashRegisterInput = z.infer<typeof closeCashRegisterSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type CreateChargeInput = z.infer<typeof createChargeSchema>;
