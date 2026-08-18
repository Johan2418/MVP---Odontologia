import "server-only";

import { endOfDay, endOfWeek, startOfDay, startOfMonth, startOfWeek } from "date-fns";

import { prisma } from "@/lib/prisma";

function toNum(value: unknown): number {
  if (value === null || value === undefined) return 0;
  return Number(value);
}

export interface DashboardData {
  appointmentsToday: {
    id: string;
    startAt: Date;
    endAt: Date;
    status: string;
    reason: string | null;
    patient: { id: string; firstName: string; lastName: string; historyNumber: string };
    professional: { id: string; firstName: string; lastName: string; color: string };
  }[];
  paymentsToday: number;
  pendingBalance: number;
  patientsThisMonth: number;
  totalPatients: number;
  upcomingAppointments: {
    id: string;
    startAt: Date;
    status: string;
    patient: { firstName: string; lastName: string; historyNumber: string };
  }[];
  weekAppointmentsCount: number;
  weekCompletedCount: number;
  chargesPendingCount: number;
}

export async function getDashboardData(clinicId: string): Promise<DashboardData> {
  const now = new Date();
  const dayStart = startOfDay(now);
  const dayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [appointmentsToday, paymentsToday, pendingBalance, patientsThisMonth, totalPatients, upcomingAppointments, weekAppointments, weekCompleted, chargesPendingCount] =
    await Promise.all([
      prisma.appointment.findMany({
        where: { clinicId, startAt: { gte: dayStart, lte: dayEnd } },
        orderBy: { startAt: "asc" },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          status: true,
          reason: true,
          patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
          professional: { select: { id: true, firstName: true, lastName: true, color: true } },
        },
      }),
      prisma.payment.aggregate({
        where: { clinicId, date: { gte: dayStart, lte: dayEnd } },
        _sum: { amount: true },
      }),
      prisma.charge.aggregate({
        where: { clinicId, status: { in: ["PENDING", "PARTIALLY_PAID"] } },
        _sum: { balance: true },
      }),
      prisma.patient.count({ where: { clinicId, createdAt: { gte: monthStart } } }),
      prisma.patient.count({ where: { clinicId, deletedAt: null } }),
      prisma.appointment.findMany({
        where: {
          clinicId,
          startAt: { gte: now },
          status: { in: ["SCHEDULED", "PENDING_CONFIRMATION", "CONFIRMED"] },
        },
        orderBy: { startAt: "asc" },
        take: 5,
        select: {
          id: true,
          startAt: true,
          status: true,
          patient: { select: { firstName: true, lastName: true, historyNumber: true } },
        },
      }),
      prisma.appointment.count({
        where: { clinicId, startAt: { gte: weekStart, lte: weekEnd }, status: { notIn: ["CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED", "NO_SHOW"] } },
      }),
      prisma.appointment.count({ where: { clinicId, startAt: { gte: weekStart, lte: weekEnd }, status: "COMPLETED" } }),
      prisma.charge.count({ where: { clinicId, status: { in: ["PENDING", "PARTIALLY_PAID"] } } }),
    ]);

  return {
    appointmentsToday,
    paymentsToday: toNum(paymentsToday._sum.amount),
    pendingBalance: toNum(pendingBalance._sum.balance),
    patientsThisMonth,
    totalPatients,
    upcomingAppointments,
    weekAppointmentsCount: weekAppointments,
    weekCompletedCount: weekCompleted,
    chargesPendingCount,
  };
}
