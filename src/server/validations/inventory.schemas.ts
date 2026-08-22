import { z } from "zod";

export const createInventoryItemSchema = z.object({
  code: z.string().min(1, "El código es requerido"),
  name: z.string().min(1, "El nombre del insumo es requerido"),
  categoryId: z.string().optional().nullable(),
  brand: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  unit: z.string().default("unidad"),
  stock: z.number().min(0).default(0),
  minStock: z.number().min(0).default(5),
  cost: z.number().min(0).default(0),
  supplierId: z.string().optional().nullable(),
  lot: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
});

export const updateInventoryItemSchema = createInventoryItemSchema.partial();

export const createMovementSchema = z.object({
  itemId: z.string().min(1, "Insumo requerido"),
  type: z.enum(["IN", "OUT", "ADJUSTMENT", "CLINICAL_USE", "EXPIRATION", "LOSS"]),
  quantity: z.number().positive("La cantidad debe ser mayor a 0"),
  unitCost: z.number().min(0).optional().nullable(),
  reason: z.string().min(1, "Debe especificar el motivo o justificación"),
});

export const createSupplierSchema = z.object({
  companyName: z.string().min(1, "El nombre de la empresa es requerido"),
  contactName: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email("Correo inválido").optional().nullable().or(z.literal("")),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;
export type UpdateInventoryItemInput = z.infer<typeof updateInventoryItemSchema>;
export type CreateMovementInput = z.infer<typeof createMovementSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
