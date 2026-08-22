"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  createInventoryItemSchema,
  updateInventoryItemSchema,
  createMovementSchema,
  createSupplierSchema,
} from "@/server/validations/inventory.schemas";
import {
  listInventoryItems,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  recordMovement,
  listSuppliers,
  createSupplier,
  listProductCategories,
} from "@/server/services/inventory.service";

export async function listInventoryItemsAction(filters?: {
  search?: string;
  categoryId?: string;
  lowStockOnly?: boolean;
}): Promise<ActionResult> {
  const user = await requirePermission("inventory", "view");
  try {
    const data = await listInventoryItems(user.clinicId, filters);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getInventoryItemAction(itemId: string): Promise<ActionResult> {
  const user = await requirePermission("inventory", "view");
  try {
    const data = await getInventoryItem(user.clinicId, itemId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createInventoryItemAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("inventory", "create");
  const meta = await getRequestMeta();
  const parsed = createInventoryItemSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createInventoryItem(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Insumo creado exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateInventoryItemAction(itemId: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("inventory", "update");
  const meta = await getRequestMeta();
  const parsed = updateInventoryItemSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await updateInventoryItem(user.clinicId, itemId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Insumo actualizado exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function recordMovementAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("inventory", "create");
  const meta = await getRequestMeta();
  const parsed = createMovementSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await recordMovement(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Movimiento registrado y stock actualizado") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function listSuppliersAction(): Promise<ActionResult> {
  const user = await requirePermission("suppliers", "view");
  try {
    const data = await listSuppliers(user.clinicId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function createSupplierAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("suppliers", "create");
  const meta = await getRequestMeta();
  const parsed = createSupplierSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  }

  try {
    const result = await createSupplier(user.clinicId, parsed.data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Proveedor creado exitosamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function listProductCategoriesAction(): Promise<ActionResult> {
  const user = await requirePermission("inventory", "view");
  try {
    const data = await listProductCategories(user.clinicId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
