import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import { round2 } from "@/lib/money";
import type {
  CreateInventoryItemInput,
  UpdateInventoryItemInput,
  CreateMovementInput,
  CreateSupplierInput,
} from "@/server/validations/inventory.schemas";

// ─── Insumos / Productos ───────────────────────────────────────────────────

export async function listInventoryItems(
  clinicId: string,
  filters?: { search?: string; categoryId?: string; lowStockOnly?: boolean },
) {
  const where: Record<string, unknown> = { clinicId, active: true };
  if (filters?.categoryId) where.categoryId = filters.categoryId;
  if (filters?.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { code: { contains: filters.search, mode: "insensitive" } },
      { brand: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  const items = await prisma.inventoryItem.findMany({
    where,
    include: {
      category: true,
      supplier: true,
    },
    orderBy: { name: "asc" },
  });

  if (filters?.lowStockOnly) {
    return items.filter((item) => Number(item.stock) <= Number(item.minStock));
  }

  return items;
}

export async function getInventoryItem(clinicId: string, itemId: string) {
  const item = await prisma.inventoryItem.findFirst({
    where: { id: itemId, clinicId },
    include: {
      category: true,
      supplier: true,
      movements: {
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });
  if (!item) throw new AppError("Insumo no encontrado", { code: "NOT_FOUND", status: 404 });
  return item;
}

export async function createInventoryItem(
  clinicId: string,
  input: CreateInventoryItemInput,
  ctx: AuditContext,
) {
  const existing = await prisma.inventoryItem.findFirst({
    where: { clinicId, code: input.code.trim() },
  });
  if (existing) {
    throw new AppError("Ya existe un insumo con este código", { code: "DUPLICATE", status: 409 });
  }

  const item = await prisma.inventoryItem.create({
    data: {
      clinicId,
      code: input.code.trim(),
      name: input.name.trim(),
      categoryId: input.categoryId || null,
      brand: input.brand?.trim() || null,
      description: input.description?.trim() || null,
      unit: input.unit || "unidad",
      stock: round2(input.stock || 0),
      minStock: round2(input.minStock || 5),
      cost: round2(input.cost || 0),
      supplierId: input.supplierId || null,
      lot: input.lot?.trim() || null,
      expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
      location: input.location?.trim() || null,
      active: true,
    },
    include: { category: true, supplier: true },
  });

  // Si se inicializó con stock mayor a 0, registrar movimiento inicial
  if (input.stock && input.stock > 0) {
    await prisma.inventoryMovement.create({
      data: {
        clinicId,
        itemId: item.id,
        type: "IN",
        quantity: round2(input.stock),
        unitCost: round2(input.cost || 0),
        balanceAfter: round2(input.stock),
        reason: "Inventario inicial",
        userId: ctx.userId ?? null,
      },
    });
  }

  await audit(ctx, {
    action: "inventory.create_item",
    entity: "InventoryItem",
    entityId: item.id,
    after: { code: input.code, name: input.name, stock: input.stock },
  });

  return item;
}

export async function updateInventoryItem(
  clinicId: string,
  itemId: string,
  input: UpdateInventoryItemInput,
  ctx: AuditContext,
) {
  const existing = await prisma.inventoryItem.findFirst({
    where: { id: itemId, clinicId },
  });
  if (!existing) throw new AppError("Insumo no encontrado", { code: "NOT_FOUND", status: 404 });

  const updated = await prisma.inventoryItem.update({
    where: { id: itemId },
    data: {
      ...(input.name ? { name: input.name.trim() } : {}),
      ...(input.brand !== undefined ? { brand: input.brand?.trim() || null } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId || null } : {}),
      ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
      ...(input.unit ? { unit: input.unit } : {}),
      ...(input.minStock !== undefined ? { minStock: round2(input.minStock) } : {}),
      ...(input.cost !== undefined ? { cost: round2(input.cost) } : {}),
      ...(input.supplierId !== undefined ? { supplierId: input.supplierId || null } : {}),
      ...(input.lot !== undefined ? { lot: input.lot?.trim() || null } : {}),
      ...(input.expiryDate !== undefined ? { expiryDate: input.expiryDate ? new Date(input.expiryDate) : null } : {}),
      ...(input.location !== undefined ? { location: input.location?.trim() || null } : {}),
    },
    include: { category: true, supplier: true },
  });

  await audit(ctx, {
    action: "inventory.update_item",
    entity: "InventoryItem",
    entityId: itemId,
    after: input,
  });

  return updated;
}

// ─── Movimientos y Kardex ──────────────────────────────────────────────────

export async function recordMovement(
  clinicId: string,
  input: CreateMovementInput,
  ctx: AuditContext,
) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.inventoryItem.findFirst({
      where: { id: input.itemId, clinicId },
    });
    if (!item) throw new AppError("Insumo no encontrado", { code: "NOT_FOUND", status: 404 });

    const currentStock = Number(item.stock);
    const qty = round2(input.quantity);
    let newStock = currentStock;

    if (input.type === "IN") {
      newStock = round2(currentStock + qty);
    } else if (input.type === "ADJUSTMENT") {
      newStock = qty;
    } else {
      // OUT, CLINICAL_USE, EXPIRATION, LOSS
      if (currentStock < qty) {
        throw new AppError(`Stock insuficiente (${currentStock} disponibles, se solicitan ${qty})`, {
          code: "INSUFFICIENT_STOCK",
          status: 400,
        });
      }
      newStock = round2(currentStock - qty);
    }

    const movement = await tx.inventoryMovement.create({
      data: {
        clinicId,
        itemId: input.itemId,
        type: input.type,
        quantity: input.type === "IN" ? qty : -qty,
        unitCost: input.unitCost !== undefined && input.unitCost !== null ? round2(input.unitCost) : item.cost,
        balanceAfter: newStock,
        reason: input.reason.trim(),
        userId: ctx.userId ?? null,
      },
    });

    await tx.inventoryItem.update({
      where: { id: input.itemId },
      data: { stock: newStock },
    });

    await audit(ctx, {
      action: "inventory.movement",
      entity: "InventoryMovement",
      entityId: movement.id,
      after: { itemId: input.itemId, type: input.type, quantity: qty, balanceAfter: newStock },
    });

    return movement;
  });
}

// ─── Proveedores ────────────────────────────────────────────────────────────

export async function listSuppliers(clinicId: string) {
  return prisma.supplier.findMany({
    where: { clinicId, active: true },
    include: {
      _count: { select: { inventoryItems: true } },
    },
    orderBy: { companyName: "asc" },
  });
}

export async function createSupplier(
  clinicId: string,
  input: CreateSupplierInput,
  ctx: AuditContext,
) {
  const supplier = await prisma.supplier.create({
    data: {
      clinicId,
      companyName: input.companyName.trim(),
      contactName: input.contactName?.trim() || null,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
    },
  });

  await audit(ctx, {
    action: "supplier.create",
    entity: "Supplier",
    entityId: supplier.id,
    after: { companyName: input.companyName },
  });

  return supplier;
}

// ─── Categorías de Insumos ──────────────────────────────────────────────────

export async function listProductCategories(clinicId: string) {
  let categories = await prisma.productCategory.findMany({
    where: { clinicId, active: true },
    orderBy: { name: "asc" },
  });

  if (categories.length === 0) {
    const defaults = ["Anestésicos", "Restauración y Resinas", "Endodoncia", "Ortodoncia", "Descartables y Bioseguridad", "Instrumental"];
    for (const name of defaults) {
      await prisma.productCategory.upsert({
        where: { clinicId_name: { clinicId, name } },
        update: { active: true },
        create: { clinicId, name, active: true },
      });
    }
    categories = await prisma.productCategory.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
    });
  }

  return categories;
}
