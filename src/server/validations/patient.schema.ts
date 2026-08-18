import { z } from "zod";

export const patientSchema = z.object({
  firstName: z.string().min(1, "El nombre es requerido").max(100),
  lastName: z.string().min(1, "El apellido es requerido").max(100),
  documentType: z.string().max(20).optional().nullable(),
  documentNumber: z
    .string()
    .max(30)
    .optional()
    .nullable()
    .refine((v) => !v || /^[A-Za-z0-9-]+$/.test(v), {
      message: "El documento contiene caracteres no válidos",
    }),
  birthDate: z.coerce.date().optional().nullable().refine((d) => !d || d < new Date(), {
    message: "La fecha de nacimiento debe ser anterior a hoy",
  }),
  sex: z.enum(["M", "F"]).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  altPhone: z.string().max(30).optional().nullable(),
  email: z.email("Ingrese un correo válido").optional().nullable().or(z.literal("").nullable()),
  address: z.string().max(255).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  occupation: z.string().max(100).optional().nullable(),
  maritalStatus: z.string().max(50).optional().nullable(),
  emergencyContactName: z.string().max(150).optional().nullable(),
  emergencyContactPhone: z.string().max(30).optional().nullable(),
  insurer: z.string().max(100).optional().nullable(),
  policyNumber: z.string().max(50).optional().nullable(),
  referralSource: z.string().max(100).optional().nullable(),
  generalObservations: z.string().max(2000).optional().nullable(),
});

export type PatientInput = z.infer<typeof patientSchema>;
