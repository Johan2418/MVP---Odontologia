import { requirePermission } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default async function InventarioPage() {
  await requirePermission("inventory");
  return (
    <ModulePlaceholder
      title="Inventario"
      description="Insumos odontológicos, movimientos y proveedores."
      planned={[
        "Productos con stock, stock mínimo, lote y vencimiento",
        "Movimientos con kardex: entrada, salida, ajuste, uso clínico",
        "Alertas de stock bajo, agotado y próximo a vencer",
        "Registro de proveedores",
      ]}
    />
  );
}
