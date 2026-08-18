import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import { slugify } from "@/lib/utils";

/**
 * Catálogos administrables desde Configuración.
 * Cada catálogo mapea a un modelo Prisma y a los campos editables.
 */
export const CATALOGS = [
  { key: "specialties", label: "Especialidades", model: "specialty", hasCode: false, hasColor: false, hasPrice: false, hasDuration: false, hasCategory: false },
  { key: "appointment-types", label: "Tipos de cita", model: "appointmentType", hasCode: false, hasColor: true, hasPrice: false, hasDuration: true, hasCategory: false },
  { key: "payment-methods", label: "Formas de pago", model: "paymentMethod", hasCode: false, hasColor: false, hasPrice: false, hasDuration: false, hasCategory: false },
  { key: "procedures", label: "Procedimientos", model: "procedureCatalog", hasCode: true, hasColor: false, hasPrice: true, hasDuration: true, hasCategory: true },
  { key: "symptoms", label: "Síntomas", model: "symptom", hasCode: false, hasColor: false, hasPrice: false, hasDuration: false, hasCategory: false },
  { key: "diagnoses", label: "Diagnósticos", model: "diagnosis", hasCode: true, hasColor: false, hasPrice: false, hasDuration: false, hasCategory: false },
  { key: "tooth-conditions", label: "Estados del odontograma", model: "toothCondition", hasCode: true, hasColor: true, hasPrice: false, hasDuration: false, hasCategory: false },
  { key: "document-categories", label: "Categorías de documentos", model: "documentCategory", hasCode: false, hasColor: false, hasPrice: false, hasDuration: false, hasCategory: false },
  { key: "product-categories", label: "Categorías de productos", model: "productCategory", hasCode: false, hasColor: false, hasPrice: false, hasDuration: false, hasCategory: false },
] as const;

export type CatalogKey = (typeof CATALOGS)[number]["key"];

export interface CatalogItemInput {
  name: string;
  code?: string;
  color?: string;
  durationMinutes?: number;
  price?: number;
  category?: string;
  description?: string;
}

const delegates = {
  specialty: prisma.specialty,
  appointmentType: prisma.appointmentType,
  paymentMethod: prisma.paymentMethod,
  procedureCatalog: prisma.procedureCatalog,
  symptom: prisma.symptom,
  diagnosis: prisma.diagnosis,
  toothCondition: prisma.toothCondition,
  documentCategory: prisma.documentCategory,
  productCategory: prisma.productCategory,
} as const;

function configFor(key: CatalogKey) {
  const config = CATALOGS.find((c) => c.key === key);
  if (!config) throw new AppError("Catálogo no válido", { code: "BAD_CATALOG", status: 400 });
  return config;
}

export async function listCatalog(clinicId: string, key: CatalogKey) {
  const config = configFor(key);
  const delegate = delegates[config.model as keyof typeof delegates];
  // Los catálogos se filtran por clínica cuando tienen clinicId.
  return (delegate as { findMany: (args: object) => Promise<unknown> }).findMany({
    where: { clinicId },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  }) as Promise<
    { id: string; name: string; code: string | null; color: string | null; price: unknown; durationMinutes: number | null; category: string | null; description: string | null; active: boolean }[]
  >;
}

export async function createCatalogItem(
  clinicId: string,
  key: CatalogKey,
  input: CatalogItemInput,
  ctx: AuditContext,
): Promise<void> {
  const config = configFor(key);
  const name = input.name.trim();
  if (!name) throw new AppError("El nombre es requerido", { code: "VALIDATION", status: 400 });

  const base = {
    clinicId,
    name,
    description: config.model !== "procedureCatalog" && config.model !== "specialty" ? null : (input.description ?? null),
  };

  const data: Record<string, unknown> = { ...base };

  if (config.hasCode) {
    const code = (input.code ?? slugify(name)).toUpperCase();
    const existing = await listCatalog(clinicId, key);
    if (existing.some((item) => (item.code ?? "").toUpperCase() === code)) {
      throw new AppError("Ya existe un elemento con ese código", { code: "DUPLICATE", status: 409 });
    }
    data.code = code;
  }
  if (config.hasColor) data.color = input.color || "#94a3b8";
  if (config.hasDuration) data.durationMinutes = input.durationMinutes ?? 30;
  if (config.hasPrice) data.price = input.price ?? 0;
  if (config.hasCategory) data.category = input.category || null;

  const delegate = delegates[config.model as keyof typeof delegates] as unknown as {
    create: (args: { data: Record<string, unknown> }) => Promise<{ id: string }>;
  };
  const created = await delegate.create({ data });

  await audit(ctx, {
    action: `catalog.create.${config.model}`,
    entity: config.model,
    entityId: created.id,
    after: data,
  });
}

export async function toggleCatalogItem(
  clinicId: string,
  key: CatalogKey,
  id: string,
  active: boolean,
  ctx: AuditContext,
): Promise<void> {
  const config = configFor(key);
  const delegate = delegates[config.model as keyof typeof delegates] as unknown as {
    update: (args: { where: { id: string }; data: { active: boolean } }) => Promise<{ id: string }>;
  };
  await delegate.update({ where: { id }, data: { active } });

  await audit(ctx, {
    action: active ? `catalog.activate.${config.model}` : `catalog.deactivate.${config.model}`,
    entity: config.model,
    entityId: id,
    after: { active },
  });
}
