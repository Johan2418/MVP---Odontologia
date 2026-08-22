import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { ReportsClient } from "@/components/reports/reports-client";
import { getGeneralReport } from "@/server/services/reports.service";

export const metadata = {
  title: "Reportes y Estadísticas",
};

export default async function ReportesPage() {
  const user = await requirePermission("reports", "view");

  // Rango inicial: primer día del mes actual hasta hoy
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);

  const initialStartDate = firstDay.toISOString().split("T")[0]!;
  const initialEndDate = now.toISOString().split("T")[0]!;

  const initialData = await getGeneralReport(user.clinicId, {
    startDate: firstDay,
    endDate: now,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reportes y Estadísticas"
        description="Indicadores clave de rendimiento, asistencia de pacientes, recaudación y procedimientos."
        breadcrumbs={[{ label: "Reportes" }]}
      />

      <ReportsClient
        initialData={initialData}
        initialStartDate={initialStartDate}
        initialEndDate={initialEndDate}
      />
    </div>
  );
}
