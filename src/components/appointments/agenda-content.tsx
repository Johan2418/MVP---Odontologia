import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AgendaClient } from "./agenda-client";

export async function AgendaContent() {
  const user = await requirePermission("appointments", "view");

  // Load professionals for filter
  const professionals = await prisma.professional.findMany({
    where: { clinicId: user.clinicId, active: true },
    orderBy: { firstName: "asc" },
    select: { id: true, firstName: true, lastName: true, color: true },
  });

  // Load current week appointments (Mon-Sun)
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + mondayOffset);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const rawAppointments = await prisma.appointment.findMany({
    where: {
      clinicId: user.clinicId,
      startAt: { gte: weekStart },
      endAt: { lte: weekEnd },
    },
    orderBy: { startAt: "asc" },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true, color: true } },
      appointmentType: { select: { id: true, name: true, color: true } },
      office: { select: { id: true, name: true } },
    },
  });

  const appointments = rawAppointments.map((a) => ({
    id: a.id,
    startAt: a.startAt.toISOString(),
    endAt: a.endAt.toISOString(),
    durationMinutes: a.durationMinutes,
    status: a.status,
    reason: a.reason ?? null,
    patient: a.patient,
    professional: a.professional,
    appointmentType: a.appointmentType,
    office: a.office,
  }));

  return (
    <AgendaClient
      initialAppointments={appointments}
      professionals={professionals}
      initialDate={now.toISOString()}
    />
  );
}
