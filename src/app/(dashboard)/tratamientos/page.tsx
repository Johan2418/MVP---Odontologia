import { requirePermission } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default async function TratamientosPage() {
  await requirePermission("treatments");
  return (
    <ModulePlaceholder
      title="Tratamientos"
      description="Planes de tratamiento y procedimientos."
      planned={[
        "Planes de tratamiento con estados (borrador → completado)",
        "Procedimientos por pieza dental y superficie",
        "Catálogo de procedimientos configurable",
        "Vinculación con presupuestos y cobros",
      ]}
    />
  );
}
