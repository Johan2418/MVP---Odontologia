import { requirePermission } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default async function ReportesPage() {
  await requirePermission("reports");
  return (
    <ModulePlaceholder
      title="Reportes"
      description="Estadísticas y exportaciones administrativas."
      planned={[
        "Reportes de pacientes, citas, tratamientos, finanzas e inventario",
        "Filtros por rango de fechas",
        "Exportación a CSV/PDF",
        "Indicadores de asistencia, cancelaciones y procedimientos frecuentes",
      ]}
    />
  );
}
