"use server";

import { requirePermission, getRequestMeta } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  listAppointments,
  getAppointment,
  createAppointment,
  updateAppointment,
  transitionStatus,
  rescheduleAppointment,
  getDaySchedule,
  getAppointmentFormData,
  getAppointmentStats,
  type AppointmentFilters,
  type CreateAppointmentInput,
  type UpdateAppointmentInput,
} from "@/server/services/appointments.service";
import type { AppointmentStatus } from "@/generated/prisma/enums";

// ─── Queries ────────────────────────────────────────────────────────────────

export async function listAppointmentsAction(filters: AppointmentFilters = {}): Promise<ActionResult> {
  const user = await requirePermission("appointments", "view");
  try {
    const appointments = await listAppointments(user.clinicId, filters);
    return ok(appointments) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getAppointmentAction(appointmentId: string): Promise<ActionResult> {
  const user = await requirePermission("appointments", "view");
  try {
    const apt = await getAppointment(user.clinicId, appointmentId);
    return ok(apt) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getAppointmentFormDataAction(): Promise<ActionResult> {
  const user = await requirePermission("appointments", "view");
  try {
    const data = await getAppointmentFormData(user.clinicId);
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getDayScheduleAction(professionalId: string, date: string): Promise<ActionResult> {
  const user = await requirePermission("appointments", "view");
  try {
    const schedule = await getDaySchedule(user.clinicId, professionalId, new Date(date));
    return ok(schedule) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function getAppointmentStatsAction(dateFrom: string, dateTo: string): Promise<ActionResult> {
  const user = await requirePermission("appointments", "view");
  try {
    const stats = await getAppointmentStats(user.clinicId, new Date(dateFrom), new Date(dateTo));
    return ok(stats) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

// ─── Mutations ──────────────────────────────────────────────────────────────

export async function createAppointmentAction(input: unknown): Promise<ActionResult> {
  const user = await requirePermission("appointments", "create");
  const meta = await getRequestMeta();

  const data = input as CreateAppointmentInput;
  if (!data.patientId || !data.professionalId || !data.startAt || !data.durationMinutes) {
    return fail("Faltan campos requeridos");
  }

  try {
    const result = await createAppointment(user.clinicId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Cita creada correctamente") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function updateAppointmentAction(appointmentId: string, input: unknown): Promise<ActionResult> {
  const user = await requirePermission("appointments", "update");
  const meta = await getRequestMeta();

  const data = input as UpdateAppointmentInput;
  if (!data.patientId || !data.professionalId || !data.startAt || !data.durationMinutes) {
    return fail("Faltan campos requeridos");
  }

  try {
    const result = await updateAppointment(user.clinicId, appointmentId, data, {
      clinicId: user.clinicId,
      userId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result, "Cita actualizada") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function transitionAppointmentStatusAction(
  appointmentId: string,
  toStatus: string,
  reason?: string,
): Promise<ActionResult> {
  const user = await requirePermission("appointments", "update");
  const meta = await getRequestMeta();

  try {
    await transitionStatus(
      user.clinicId,
      appointmentId,
      toStatus as AppointmentStatus,
      reason,
      {
        clinicId: user.clinicId,
        userId: user.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
      },
    );
    return ok(undefined, "Estado actualizado");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function rescheduleAppointmentAction(
  appointmentId: string,
  newStartAt: string,
  newDurationMinutes: number,
  reason?: string,
): Promise<ActionResult> {
  const user = await requirePermission("appointments", "update");
  const meta = await getRequestMeta();

  try {
    const result = await rescheduleAppointment(
      user.clinicId,
      appointmentId,
      newStartAt,
      newDurationMinutes,
      reason,
      {
        clinicId: user.clinicId,
        userId: user.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
      },
    );
    return ok(result, "Cita reprogramada") as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
