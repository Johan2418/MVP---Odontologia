"use server";

import { redirect } from "next/navigation";

import { getRequestMeta, requirePermission } from "@/lib/auth";
import { fail, ok, toUserMessage, type ActionResult } from "@/lib/errors";
import { clinicInfoSchema, scheduleSchema } from "@/server/validations/clinic.schema";
import { createUserSchema } from "@/server/validations/user.schema";
import { createUser, setUserActive } from "@/server/services/users.service";
import { updateClinicInfo, updateSchedule } from "@/server/services/clinic.service";
import {
  createCatalogItem,
  toggleCatalogItem,
  type CatalogKey,
} from "@/server/services/catalogs.service";
import { z } from "zod";

function zodErrors(error: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

export async function createUserAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("users", "create");
  const meta = await getRequestMeta();

  const parsed = createUserSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    roleIds: formData.getAll("roleIds"),
    professionalId: formData.get("professionalId") || null,
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return fail("Revise los datos ingresados", zodErrors(parsed.error));

  try {
    await createUser(
      user.clinicId,
      parsed.data,
      { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent },
    );
    return ok(undefined, "Usuario creado correctamente");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function toggleUserActiveAction(formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("users", "update");
  const meta = await getRequestMeta();
  const userId = String(formData.get("userId") ?? "");
  const active = formData.get("active") === "true";

  try {
    await setUserActive(user.clinicId, userId, active, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, active ? "Usuario activado" : "Usuario desactivado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateClinicAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings", "update");
  const meta = await getRequestMeta();

  const parsed = clinicInfoSchema.safeParse({
    name: formData.get("name"),
    legalName: formData.get("legalName") || null,
    taxId: formData.get("taxId") || null,
    address: formData.get("address") || null,
    phone: formData.get("phone") || null,
    whatsapp: formData.get("whatsapp") || null,
    email: formData.get("email") || null,
    website: formData.get("website") || null,
  });
  if (!parsed.success) return fail("Revise los datos ingresados", zodErrors(parsed.error));

  try {
    await updateClinicInfo(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Información actualizada");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateScheduleAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings", "update");
  const meta = await getRequestMeta();

  const workDays = formData
    .getAll("workDays")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);

  const parsed = scheduleSchema.safeParse({
    workDays: workDays.length ? workDays : [1, 2, 3, 4, 5],
    openTime: formData.get("openTime"),
    closeTime: formData.get("closeTime"),
  });
  if (!parsed.success) return fail("Revise el horario ingresado", zodErrors(parsed.error));

  try {
    await updateSchedule(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(undefined, "Horario actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

const catalogKeySchema = z.enum([
  "specialties",
  "appointment-types",
  "payment-methods",
  "procedures",
  "symptoms",
  "diagnoses",
  "tooth-conditions",
  "document-categories",
  "product-categories",
]);

export async function createCatalogItemAction(
  key: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requirePermission("settings", "update");
  const meta = await getRequestMeta();

  const parsedKey = catalogKeySchema.safeParse(key);
  if (!parsedKey.success) return fail("Catálogo no válido");
  const catalogKey = parsedKey.data as CatalogKey;

  const parsed = z
    .object({
      name: z.string().min(1, "El nombre es requerido"),
      code: z.string().optional().or(z.literal("")),
      color: z.string().optional().or(z.literal("")),
      durationMinutes: z.coerce.number().int().min(0).optional().or(z.literal("")),
      price: z.coerce.number().min(0).optional().or(z.literal("")),
      category: z.string().optional().or(z.literal("")),
      description: z.string().optional().or(z.literal("")),
    })
    .safeParse({
      name: formData.get("name"),
      code: formData.get("code"),
      color: formData.get("color"),
      durationMinutes: formData.get("durationMinutes"),
      price: formData.get("price"),
      category: formData.get("category"),
      description: formData.get("description"),
    });

  if (!parsed.success) return fail("Revise los datos ingresados", zodErrors(parsed.error));

  try {
    await createCatalogItem(
      user.clinicId,
      catalogKey,
      {
        name: parsed.data.name,
        code: parsed.data.code || undefined,
        color: parsed.data.color || undefined,
        durationMinutes: parsed.data.durationMinutes === "" ? undefined : Number(parsed.data.durationMinutes),
        price: parsed.data.price === "" ? undefined : Number(parsed.data.price),
        category: parsed.data.category || undefined,
        description: parsed.data.description || undefined,
      },
      { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent },
    );
    return ok(undefined, "Elemento creado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function toggleCatalogItemAction(formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings", "update");
  const meta = await getRequestMeta();

  const parsed = z
    .object({ key: catalogKeySchema, id: z.string().min(1), active: z.enum(["true", "false"]) })
    .safeParse({
      key: formData.get("key"),
      id: formData.get("id"),
      active: formData.get("active"),
    });
  if (!parsed.success) return fail("Datos no válidos");

  try {
    await toggleCatalogItem(
      user.clinicId,
      parsed.data.key as CatalogKey,
      parsed.data.id,
      parsed.data.active === "true",
      { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent },
    );
    return ok(undefined, "Estado actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export { redirect as _redirect };
