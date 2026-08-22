"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  Calendar,
  Users,
  Download,
  TrendingUp,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { getGeneralReportAction } from "@/server/actions/reports.actions";

interface ReportData {
  kpis: {
    totalRevenue: number;
    totalAppointments: number;
    completedAppointments: number;
    attendanceRate: number;
    newPatientsCount: number;
    lowStockCount: number;
  };
  revenueByMethod: Array<{ method: string; amount: number }>;
  appointmentsByStatus: Array<{ status: string; count: number }>;
  topProcedures: Array<{ name: string; count: number; totalGross: number }>;
}

interface Props {
  initialData: ReportData;
  initialStartDate: string;
  initialEndDate: string;
}

export function ReportsClient({ initialData, initialStartDate, initialEndDate }: Props) {
  const [data, setData] = useState<ReportData>(initialData);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [loading, setLoading] = useState(false);

  const handleFilter = async () => {
    setLoading(true);
    try {
      const res = await getGeneralReportAction(startDate, endDate);
      if (res.ok && res.data) {
        setData(res.data as ReportData);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    let csv = "REPORTE GENERAL DE GESTIÓN CLÍNICA\n";
    csv += `Rango de Fechas: ${startDate} al ${endDate}\n\n`;
    csv += "INDICADORES PRINCIPALES (KPIs)\n";
    csv += `Ingresos Totales,$${data.kpis.totalRevenue}\n`;
    csv += `Total Citas Agendadas,${data.kpis.totalAppointments}\n`;
    csv += `Citas Atendidas,${data.kpis.completedAppointments}\n`;
    csv += `Tasa de Asistencia,${data.kpis.attendanceRate}%\n`;
    csv += `Nuevos Pacientes Registrados,${data.kpis.newPatientsCount}\n\n`;

    csv += "INGRESOS POR MÉTODO DE PAGO\n";
    csv += "Método,Monto Total ($)\n";
    for (const r of data.revenueByMethod) {
      csv += `"${r.method}",${r.amount}\n`;
    }

    csv += "\nPROCEDIMIENTOS MÁS REALIZADOS\n";
    csv += "Procedimiento,Cantidad,Total Facturado ($)\n";
    for (const p of data.topProcedures) {
      csv += `"${p.name}",${p.count},${p.totalGross}\n`;
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `reporte_clinica_${startDate}_al_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const STATUS_LABELS: Record<string, string> = {
    SCHEDULED: "Programadas",
    CONFIRMED: "Confirmadas",
    ARRIVED: "En Sala de Espera",
    IN_PROGRESS: "En Atención",
    COMPLETED: "Completadas",
    CANCELLED: "Canceladas",
    NO_SHOW: "No Asistió",
  };

  return (
    <div className="space-y-6">
      {/* Selector de Rango de Fechas y Botón de Exportación */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500">Desde:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500">Hasta:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <Button variant="primary" size="sm" onClick={handleFilter} loading={loading}>
            Filtrar Reporte
          </Button>
        </div>

        <Button variant="outline" size="sm" onClick={handleExportCSV}>
          <Download className="h-4 w-4 mr-1.5" />
          Exportar a CSV
        </Button>
      </Card>

      {/* Tarjetas de Métricas Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Ingresos Totales
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {formatMoney(data.kpis.totalRevenue)}
            </p>
            <p className="text-xs text-zinc-400 mt-1">En el período seleccionado</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            <DollarSign className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Citas Agendadas
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {data.kpis.totalAppointments}
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              {data.kpis.completedAppointments} atendidas ({data.kpis.attendanceRate}% asistencia)
            </p>
          </div>
          <div className="rounded-xl bg-cyan-50 p-3 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-400">
            <Calendar className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Nuevos Pacientes
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {data.kpis.newPatientsCount}
            </p>
            <p className="text-xs text-zinc-400 mt-1">Registrados en el período</p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
            <Users className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Tasa de Efectividad
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {data.kpis.attendanceRate}%
            </p>
            <p className="text-xs text-zinc-400 mt-1">Cumplimiento de agenda</p>
          </div>
          <div className="rounded-xl bg-violet-50 p-3 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400">
            <TrendingUp className="h-6 w-6" />
          </div>
        </Card>
      </div>

      {/* Tablas de Desglose */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ingresos por Método de Pago */}
        <Card className="p-6">
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Ingresos por Método de Pago
          </h3>
          {data.revenueByMethod.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">Sin ingresos en el período.</p>
          ) : (
            <div className="space-y-3">
              {data.revenueByMethod.map((r) => {
                const percent =
                  data.kpis.totalRevenue > 0
                    ? Math.round((r.amount / data.kpis.totalRevenue) * 100)
                    : 0;
                return (
                  <div key={r.method} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">{r.method}</span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        {formatMoney(r.amount)}{" "}
                        <span className="text-xs font-normal text-zinc-400">({percent}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-cyan-600 h-full rounded-full"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Estado de las Citas */}
        <Card className="p-6">
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Distribución de Citas
          </h3>
          {data.appointmentsByStatus.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">Sin citas en el período.</p>
          ) : (
            <div className="space-y-3">
              {data.appointmentsByStatus.map((s) => (
                <div
                  key={s.status}
                  className="flex items-center justify-between p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/40"
                >
                  <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    {STATUS_LABELS[s.status] || s.status}
                  </span>
                  <Badge tone="slate">{s.count} citas</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Procedimientos más Demandados */}
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Procedimientos Odontológicos más Solicitados
          </h3>
          {data.topProcedures.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">
              No hay procedimientos registrados en el período.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Procedimiento</th>
                    <th className="py-2.5 px-3 text-center">Cantidad Realizada</th>
                    <th className="py-2.5 px-3 text-right">Total Facturado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {data.topProcedures.map((p, idx) => (
                    <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                      <td className="py-2.5 px-3 font-medium text-zinc-900 dark:text-zinc-100">
                        {p.name}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-cyan-700 dark:text-cyan-400">
                        {p.count}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatMoney(p.totalGross)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
