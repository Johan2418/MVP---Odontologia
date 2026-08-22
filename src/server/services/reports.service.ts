import "server-only";

import { prisma } from "@/lib/prisma";
import { round2 } from "@/lib/money";

export interface ReportDateRange {
  startDate: Date;
  endDate: Date;
}

export async function getGeneralReport(clinicId: string, range: ReportDateRange) {
  const { startDate, endDate } = range;

  const [
    payments,
    appointments,
    newPatientsCount,
    treatmentItems,
    inventoryItems,
  ] = await Promise.all([
    // 1. Pagos en el rango
    prisma.payment.findMany({
      where: {
        clinicId,
        date: { gte: startDate, lte: endDate },
      },
      include: { method: true },
    }),

    // 2. Citas en el rango
    prisma.appointment.findMany({
      where: {
        clinicId,
        startAt: { gte: startDate, lte: endDate },
      },
      include: {
        professional: { select: { firstName: true, lastName: true } },
      },
    }),

    // 3. Nuevos pacientes registrados
    prisma.patient.count({
      where: {
        clinicId,
        createdAt: { gte: startDate, lte: endDate },
      },
    }),

    // 4. Procedimientos realizados
    prisma.treatmentItem.findMany({
      where: {
        clinicId,
        createdAt: { gte: startDate, lte: endDate },
      },
      include: {
        procedure: true,
      },
    }),

    // 5. Insumos para verificar stock bajo
    prisma.inventoryItem.findMany({
      where: {
        clinicId,
        active: true,
      },
      select: { stock: true, minStock: true },
    }),
  ]);

  const lowStockCount = inventoryItems.filter((i) => Number(i.stock) <= Number(i.minStock)).length;

  // Cálculos de Ingresos
  const totalRevenue = payments.reduce((acc, p) => acc + Number(p.amount), 0);
  const revenueByMethod: Record<string, number> = {};
  for (const p of payments) {
    const m = p.method.name;
    revenueByMethod[m] = (revenueByMethod[m] || 0) + Number(p.amount);
  }

  // Cálculos de Citas
  const totalAppointments = appointments.length;
  const statusCounts: Record<string, number> = {};
  for (const a of appointments) {
    statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
  }
  const completedAppointments = statusCounts["COMPLETED"] || 0;
  const attendanceRate = totalAppointments > 0 ? (completedAppointments / totalAppointments) * 100 : 0;

  // Procedimientos más frecuentes
  const procedureCounts: Record<string, { name: string; count: number; totalGross: number }> = {};
  for (const item of treatmentItems) {
    const name = item.procedure?.name || item.customName || "Procedimiento General";
    if (!procedureCounts[name]) {
      procedureCounts[name] = { name, count: 0, totalGross: 0 };
    }
    procedureCounts[name]!.count += 1;
    procedureCounts[name]!.totalGross += Number(item.subtotal);
  }

  const topProcedures = Object.values(procedureCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    kpis: {
      totalRevenue: round2(totalRevenue),
      totalAppointments,
      completedAppointments,
      attendanceRate: Math.round(attendanceRate),
      newPatientsCount,
      lowStockCount,
    },
    revenueByMethod: Object.entries(revenueByMethod).map(([method, amount]) => ({
      method,
      amount: round2(amount),
    })),
    appointmentsByStatus: Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    })),
    topProcedures,
  };
}
