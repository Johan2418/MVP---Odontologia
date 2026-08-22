import { z } from "zod";

export const prescriptionItemSchema = z.object({
  medicationName: z.string().min(1, "El nombre del medicamento es requerido"),
  presentation: z.string().optional().nullable(),
  concentration: z.string().optional().nullable(),
  dose: z.string().optional().nullable(),
  frequency: z.string().optional().nullable(),
  duration: z.string().optional().nullable(),
  route: z.string().optional().nullable(),
  instructions: z.string().optional().nullable(),
});

export const createPrescriptionSchema = z.object({
  patientId: z.string().min(1, "Paciente requerido"),
  professionalId: z.string().min(1, "Profesional requerido"),
  date: z.string().optional(),
  recommendations: z.string().optional().nullable(),
  warnings: z.string().optional().nullable(),
  items: z.array(prescriptionItemSchema).min(1, "Debe agregar al menos un medicamento"),
});

export const createClinicalOrderSchema = z.object({
  patientId: z.string().min(1, "Paciente requerido"),
  professionalId: z.string().min(1, "Profesional requerido"),
  type: z.enum([
    "XRAY",
    "SPECIALIST_REFERRAL",
    "POSTOP_INSTRUCTIONS",
    "EXAM_REQUEST",
    "ATTENTION_CERTIFICATE",
    "OTHER",
  ]),
  title: z.string().min(1, "El título es requerido"),
  content: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  date: z.string().optional(),
});

export const createConsentSchema = z.object({
  patientId: z.string().min(1, "Paciente requerido"),
  professionalId: z.string().min(1, "Profesional requerido"),
  templateId: z.string().optional().nullable(),
  procedureName: z.string().min(1, "El procedimiento es requerido"),
  observations: z.string().optional().nullable(),
});

export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;
export type CreateClinicalOrderInput = z.infer<typeof createClinicalOrderSchema>;
export type CreateConsentInput = z.infer<typeof createConsentSchema>;
