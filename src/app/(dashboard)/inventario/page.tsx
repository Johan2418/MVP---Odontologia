import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { InventoryClient } from "@/components/inventory/inventory-client";
import {
  listInventoryItems,
  listProductCategories,
  listSuppliers,
} from "@/server/services/inventory.service";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Inventario y Kardex",
};

export default async function InventarioPage() {
  const user = await requirePermission("inventory", "view");

  const [rawItems, categories, rawSuppliers, rawMovements] = await Promise.all([
    listInventoryItems(user.clinicId),
    listProductCategories(user.clinicId),
    listSuppliers(user.clinicId),
    prisma.inventoryMovement.findMany({
      where: { clinicId: user.clinicId },
      include: {
        item: { select: { code: true, name: true, unit: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  // Serialize Decimal fields to plain numbers for client component
  const items = JSON.parse(JSON.stringify(rawItems));
  const suppliers = JSON.parse(JSON.stringify(rawSuppliers));
  const movements = JSON.parse(JSON.stringify(rawMovements));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventario y Kardex"
        description="Gestión de insumos odontológicos, stock mínimo, vencimientos, proveedores y movimientos."
        breadcrumbs={[{ label: "Inventario" }]}
      />

      <InventoryClient
        items={items}
        categories={categories}
        suppliers={suppliers}
        movements={movements}
      />
    </div>
  );
}
