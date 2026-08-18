import { z } from "zod";

export const clinicInfoSchema = z.object({
  name: z.string().min(1, "El nombre de la clínica es requerido").max(150),
  legalName: z.string().max(200).optional().nullable(),
  taxId: z.string().max(50).optional().nullable(),
  address: z.string().max(255).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  whatsapp: z.string().max(30).optional().nullable(),
  email: z.email("Ingrese un correo válido").optional().nullable().or(z.literal("").nullable()),
  website: z.string().max(200).optional().nullable(),
});

export const scheduleSchema = z.object({
  workDays: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5]),
  openTime: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:mm"),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:mm"),
});

export type ClinicInfoInput = z.infer<typeof clinicInfoSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
