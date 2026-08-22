import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import { hasConflict, type TimeInterval } from "@/lib/appointment-utils";
import type { AppointmentStatus } from "@/generated/prisma/enums";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface AppointmentFilters {
  professionalId?: string;
  patientId?: string;
  status?: AppointmentStatus;
  officeId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string; // patient name
}

export interface CreateAppointmentInput {
  patientId: string;
  professionalId: string;
  appointmentTypeId?: string;
  specialtyId?: string;
  officeId?: string;
  startAt: string; // ISO datetime
  durationMinutes: number;
  reason?: string;
  notes?: string;
  origin?: string;
}

export type UpdateAppointmentInput = CreateAppointmentInput;

// ─── Valid status transitions ────────────────────────────────────────────────

const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  SCHEDULED: ["CONFIRMED", "CANCELLED_BY_CLINIC", "RESCHEDULED"],
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED"],
  CONFIRMED: ["PATIENT_ARRIVED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED", "NO_SHOW"],
  PATIENT_ARRIVED: ["IN_PROGRESS", "CANCELLED_BY_CLINIC", "RESCHEDULED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED_BY_CLINIC"],
  COMPLETED: [],
  CANCELLED_BY_PATIENT: ["RESCHEDULED"],
  CANCELLED_BY_CLINIC: ["RESCHEDULED"],
  RESCHEDULED: [],
  NO_SHOW: ["RESCHEDULED"],
};

function validateTransition(from: AppointmentStatus, to: AppointmentStatus): void {
  const allowed = VALID_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `No se puede cambiar de "${from}" a "${to}"`,
      { code: "INVALID_TRANSITION", status: 409 },
    );
  }
}

// ─── Conflict detection ─────────────────────────────────────────────────────

async function getOccupiedSlots(
  clinicId: string,
  professionalId: string,
  dateFrom: Date,
  dateTo: Date,
  excludeId?: string,
): Promise<TimeInterval[]> {
  const slots = await prisma.appointment.findMany({
    where: {
      clinicId,
      professionalId,
      id: excludeId ? { not: excludeId } : undefined,
      status: {
        notIn: ["CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED", "NO_SHOW"],
      },
      startAt: { lt: dateTo },
      endAt: { gt: dateFrom },
    },
    select: { startAt: true, endAt: true },
  });

  return slots.map((s) => ({ start: s.startAt, end: s.endAt }));
}

// ─── CRUD ───────────────────────────────────────────────────────────────────

export async function listAppointments(
  clinicId: string,
  filters: AppointmentFilters = {},
) {
  const where: Record<string, unknown> = { clinicId };

  if (filters.professionalId) where.professionalId = filters.professionalId;
  if (filters.patientId) where.patientId = filters.patientId;
  if (filters.status) where.status = filters.status;
  if (filters.officeId) where.officeId = filters.officeId;

  if (filters.dateFrom || filters.dateTo) {
    where.startAt = {};
    if (filters.dateFrom) (where.startAt as Record<string, unknown>).gte = filters.dateFrom;
    if (filters.dateTo) (where.startAt as Record<string, unknown>).lte = filters.dateTo;
  }

  if (filters.search) {
    const s = filters.search.trim();
    where.patient = {
      OR: [
        { firstName: { contains: s, mode: "insensitive" } },
        { lastName: { contains: s, mode: "insensitive" } },
      ],
    };
  }

  return prisma.appointment.findMany({
    where,
    orderBy: { startAt: "asc" },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true, color: true } },
      appointmentType: { select: { id: true, name: true, color: true } },
      office: { select: { id: true, name: true } },
    },
  });
}

export async function getAppointment(clinicId: string, appointmentId: string) {
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true, email: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true, color: true } },
      appointmentType: { select: { id: true, name: true, color: true, durationMinutes: true } },
      office: { select: { id: true, name: true } },
      specialty: { select: { id: true, name: true } },
      statusHistory: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!apt) throw new AppError("Cita no encontrada", { code: "NOT_FOUND", status: 404 });
  return apt;
}

export async function createAppointment(
  clinicId: string,
  input: CreateAppointmentInput,
  ctx: AuditContext,
): Promise<{ id: string }> {
  const startAt = new Date(input.startAt);
  const endAt = new Date(startAt.getTime() + input.durationMinutes * 60 * 1000);

  // Validate patient exists
  const patient = await prisma.patient.findFirst({ where: { id: input.patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  // Validate professional exists
  const prof = await prisma.professional.findFirst({ where: { id: input.professionalId, clinicId } });
  if (!prof) throw new AppError("Profesional no encontrado", { code: "NOT_FOUND", status: 404 });

  // Check schedule availability
  const dayOfWeek = startAt.getDay();
  const schedule = await prisma.professionalSchedule.findUnique({
    where: { professionalId_dayOfWeek: { professionalId: input.professionalId, dayOfWeek } },
  });

  if (!schedule || !schedule.active) {
    throw new AppError("El profesional no tiene horario configurado para este día", {
      code: "NO_SCHEDULE",
      status: 409,
    });
  }

  // Check for schedule exceptions (vacations, absences)
  const dateOnly = new Date(startAt);
  dateOnly.setHours(0, 0, 0, 0);
  const exception = await prisma.scheduleException.findFirst({
    where: {
      professionalId: input.professionalId,
      date: dateOnly,
      type: { in: ["VACATION", "ABSENCE"] },
    },
  });

  if (exception) {
    throw new AppError("El profesional no está disponible en esta fecha (ausencia/vacación)", {
      code: "SCHEDULE_EXCEPTION",
      status: 409,
    });
  }

  // Check conflicts with existing appointments
  const occupied = await getOccupiedSlots(clinicId, input.professionalId, startAt, endAt);
  const candidate: TimeInterval = { start: startAt, end: endAt };
  if (hasConflict(candidate, occupied)) {
    throw new AppError("Ya existe una cita en ese horario para este profesional", {
      code: "TIME_CONFLICT",
      status: 409,
    });
  }

  const apt = await prisma.$transaction(async (tx) => {
    const created = await tx.appointment.create({
      data: {
        clinicId,
        patientId: input.patientId,
        professionalId: input.professionalId,
        appointmentTypeId: input.appointmentTypeId || null,
        specialtyId: input.specialtyId || null,
        officeId: input.officeId || null,
        startAt,
        endAt,
        durationMinutes: input.durationMinutes,
        reason: input.reason?.trim() || null,
        notes: input.notes?.trim() || null,
        origin: (input.origin as "PHONE" | "WALK_IN" | "ONLINE" | "WHATSAPP" | "OTHER") ?? "PHONE",
        createdById: ctx.userId,
        statusHistory: {
          create: { toStatus: "SCHEDULED", changedById: ctx.userId },
        },
      },
    });

    await audit(ctx, {
      action: "appointment.create",
      entity: "Appointment",
      entityId: created.id,
      after: {
        patientId: input.patientId,
        professionalId: input.professionalId,
        startAt: startAt.toISOString(),
      },
    });

    return created;
  });

  return { id: apt.id };
}

export async function updateAppointment(
  clinicId: string,
  appointmentId: string,
  input: UpdateAppointmentInput,
  ctx: AuditContext,
): Promise<{ id: string }> {
  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId },
  });
  if (!existing) throw new AppError("Cita no encontrada", { code: "NOT_FOUND", status: 404 });

  if (existing.status !== "SCHEDULED" && existing.status !== "PENDING_CONFIRMATION" && existing.status !== "CONFIRMED") {
    throw new AppError("Solo se pueden editar citas programadas, pendientes o confirmadas", {
      code: "CANNOT_EDIT",
      status: 409,
    });
  }

  const startAt = new Date(input.startAt);
  const endAt = new Date(startAt.getTime() + input.durationMinutes * 60 * 1000);

  // Check conflicts (excluding this appointment)
  const occupied = await getOccupiedSlots(clinicId, input.professionalId, startAt, endAt, appointmentId);
  const candidate: TimeInterval = { start: startAt, end: endAt };
  if (hasConflict(candidate, occupied)) {
    throw new AppError("Ya existe una cita en ese horario para este profesional", {
      code: "TIME_CONFLICT",
      status: 409,
    });
  }

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      patientId: input.patientId,
      professionalId: input.professionalId,
      appointmentTypeId: input.appointmentTypeId || null,
      specialtyId: input.specialtyId || null,
      officeId: input.officeId || null,
      startAt,
      endAt,
      durationMinutes: input.durationMinutes,
      reason: input.reason?.trim() || null,
      notes: input.notes?.trim() || null,
      origin: (input.origin as "PHONE" | "WALK_IN" | "ONLINE" | "WHATSAPP" | "OTHER") ?? existing.origin,
    },
  });

  await audit(ctx, {
    action: "appointment.update",
    entity: "Appointment",
    entityId: appointmentId,
    before: { startAt: existing.startAt.toISOString() },
    after: { startAt: startAt.toISOString() },
  });

  return { id: appointmentId };
}

// ─── Status management ──────────────────────────────────────────────────────

export async function transitionStatus(
  clinicId: string,
  appointmentId: string,
  toStatus: AppointmentStatus,
  reason: string | undefined,
  ctx: AuditContext,
): Promise<void> {
  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId },
  });
  if (!existing) throw new AppError("Cita no encontrada", { code: "NOT_FOUND", status: 404 });

  validateTransition(existing.status, toStatus);

  const data: Record<string, unknown> = { status: toStatus };

  if (toStatus === "CANCELLED_BY_CLINIC" || toStatus === "CANCELLED_BY_PATIENT") {
    data.cancellationReason = reason?.trim() || null;
  }

  await prisma.$transaction(async (tx) => {
    await tx.appointment.update({ where: { id: appointmentId }, data });

    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId,
        fromStatus: existing.status,
        toStatus,
        changedById: ctx.userId,
        reason: reason?.trim() || null,
      },
    });
  });

  await audit(ctx, {
    action: `appointment.${toStatus.toLowerCase().replace(/_/g, ".")}`,
    entity: "Appointment",
    entityId: appointmentId,
    before: { status: existing.status },
    after: { status: toStatus },
  });
}

// ─── Reschedule ─────────────────────────────────────────────────────────────

export async function rescheduleAppointment(
  clinicId: string,
  appointmentId: string,
  newStartAt: string,
  newDurationMinutes: number,
  reason: string | undefined,
  ctx: AuditContext,
): Promise<{ newId: string }> {
  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId },
  });
  if (!existing) throw new AppError("Cita no encontrada", { code: "NOT_FOUND", status: 404 });

  // Can reschedule from many states
  const reschedulable: AppointmentStatus[] = [
    "SCHEDULED", "PENDING_CONFIRMATION", "CONFIRMED",
    "CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "NO_SHOW",
  ];
  if (!reschedulable.includes(existing.status)) {
    throw new AppError("Esta cita no se puede reprogramar", { code: "CANNOT_RESCHEDULE", status: 409 });
  }

  const startAt = new Date(newStartAt);
  const endAt = new Date(startAt.getTime() + newDurationMinutes * 60 * 1000);

  // Check conflicts
  const occupied = await getOccupiedSlots(clinicId, existing.professionalId, startAt, endAt);
  const candidate: TimeInterval = { start: startAt, end: endAt };
  if (hasConflict(candidate, occupied)) {
    throw new AppError("Ya existe una cita en ese horario para este profesional", {
      code: "TIME_CONFLICT",
      status: 409,
    });
  }

  const [newApt] = await prisma.$transaction(async (tx) => {
    // Mark old as RESCHEDULED
    await tx.appointment.update({
      where: { id: appointmentId },
      data: { status: "RESCHEDULED" },
    });

    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId,
        fromStatus: existing.status,
        toStatus: "RESCHEDULED",
        changedById: ctx.userId,
        reason: reason?.trim() || "Reprogramada",
        metadata: { newStartAt: startAt.toISOString(), newDuration: newDurationMinutes },
      },
    });

    // Create new appointment
    const newAppointment = await tx.appointment.create({
      data: {
        clinicId,
        patientId: existing.patientId,
        professionalId: existing.professionalId,
        appointmentTypeId: existing.appointmentTypeId,
        specialtyId: existing.specialtyId,
        officeId: existing.officeId,
        startAt,
        endAt,
        durationMinutes: newDurationMinutes,
        reason: existing.reason,
        notes: existing.notes,
        origin: existing.origin,
        status: "SCHEDULED",
        rescheduledFromId: appointmentId,
        createdById: ctx.userId,
        statusHistory: {
          create: { toStatus: "SCHEDULED", changedById: ctx.userId, reason: reason?.trim() || "Reprogramada" },
        },
      },
    });

    return [newAppointment];
  });

  await audit(ctx, {
    action: "appointment.reschedule",
    entity: "Appointment",
    entityId: appointmentId,
    after: { newAppointmentId: newApt.id, newStartAt: startAt.toISOString() },
  });

  return { newId: newApt.id };
}

// ─── Get day schedule (for calendar day view) ───────────────────────────────

export async function getDaySchedule(
  clinicId: string,
  professionalId: string,
  date: Date,
) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const dayOfWeek = dayStart.getDay();

  const [schedule, exception, appointments] = await Promise.all([
    prisma.professionalSchedule.findUnique({
      where: { professionalId_dayOfWeek: { professionalId, dayOfWeek } },
    }),
    prisma.scheduleException.findFirst({
      where: { professionalId, date: dayStart, type: { in: ["VACATION", "ABSENCE"] } },
    }),
    prisma.appointment.findMany({
      where: {
        clinicId,
        professionalId,
        startAt: { gte: dayStart },
        endAt: { lte: dayEnd },
      },
      orderBy: { startAt: "asc" },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, phone: true, historyNumber: true } },
        appointmentType: { select: { id: true, name: true, color: true } },
        office: { select: { id: true, name: true } },
      },
    }),
  ]);

  return {
    date: dayStart,
    schedule: schedule && schedule.active ? schedule : null,
    isUnavailable: !!exception,
    exceptionReason: exception?.reason ?? null,
    appointments,
  };
}

// ─── Helpers for list page ──────────────────────────────────────────────────

export async function getAppointmentFormData(clinicId: string) {
  const [professionals, patients, appointmentTypes, offices, specialties] = await Promise.all([
    prisma.professional.findMany({
      where: { clinicId, active: true },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true, color: true },
    }),
    prisma.patient.findMany({
      where: { clinicId, active: true, deletedAt: null },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true, historyNumber: true, phone: true },
    }),
    prisma.appointmentType.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, durationMinutes: true, color: true },
    }),
    prisma.office.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.specialty.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return { professionals, patients, appointmentTypes, offices, specialties };
}

// ─── Statistics ─────────────────────────────────────────────────────────────

export async function getAppointmentStats(clinicId: string, dateFrom: Date, dateTo: Date) {
  const where = {
    clinicId,
    startAt: { gte: dateFrom },
    endAt: { lte: dateTo },
  };

  const [total, byStatus] = await Promise.all([
    prisma.appointment.count({ where }),
    prisma.appointment.groupBy({
      by: ["status"],
      where,
      _count: true,
    }),
  ]);

  return {
    total,
    byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count])),
  };
}
