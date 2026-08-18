import { z } from "zod";

export const createUserSchema = z.object({
  fullName: z.string().min(3, "Ingrese el nombre completo").max(150),
  email: z.email("Ingrese un correo válido"),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(128, "La contraseña es demasiado larga"),
  roleIds: z.array(z.string().min(1)).min(1, "Seleccione al menos un rol"),
  professionalId: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
