"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { transitionAppointmentStatusAction, rescheduleAppointmentAction } from "@/server/actions/appointment.actions";
import { STATUS_CONFIG, VALID_TRANSITIONS, ACTION_LABELS, formatTime } from "./calendar-utils";
import type { CalendarAppointment } from "./types";

interface Props {
  appointment: CalendarAppointment;
}

export function AppointmentDetailView({ appointment }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState<string | null>(null);

  const start = new Date(appointment.startAt);
  const end = new Date(appointment.endAt);
  const statusInfo = STATUS_CONFIG[appointment.status] ?? { label: appointment.status, tone: "slate" as const };
  const transitions = VALID_TRANSITIONS[appointment.status] ?? [];

  const handleStatusChange = async (toStatus: string, reason?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await transitionAppointmentStatusAction(appointment.id, toStatus, reason);
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("Error al cambiar estado");
    } finally {
      setLoading(false);
      setShowCancel(null);
    }
  };

  const handleReschedule = async () => {
    if (!rescheduleDate) return;
    setLoading(true);
    setError(null);
    try {
      const result = await rescheduleAppointmentAction(
        appointment.id,
        new Date(rescheduleDate).toISOString(),
        appointment.durationMinutes,
        rescheduleReason || undefined,
      );
      if (result.ok) {
        router.push("/agenda");
      } else {
        setError(result.message);
      }
    } catch {
      setError("Error al reprogramar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      {/* Header card */}
      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {appointment.patient.firstName} {appointment.patient.lastName}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Historia: {appointment.patient.historyNumber} | Tel: {appointment.patient.phone ?? "—"}
            </p>
            {appointment.patient.email && (
              <p className="text-sm text-slate-500">Email: {appointment.patient.email}</p>
            )}
          </div>
          <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Fecha</p>
            <p className="text-sm font-semibold text-slate-900">
              {start.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Horario</p>
            <p className="text-sm font-semibold text-slate-900">
              {formatTime(start)} — {formatTime(end)} ({appointment.durationMinutes} min)
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Profesional</p>
            <p className="text-sm font-semibold text-slate-900">
              {appointment.professional.firstName} {appointment.professional.lastName}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Tipo</p>
            <p className="text-sm font-semibold text-slate-900">
              {appointment.appointmentType?.name ?? "Consulta"}
            </p>
          </div>
          {appointment.office && (
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Consultorio</p>
              <p className="text-sm font-semibold text-slate-900">{appointment.office.name}</p>
            </div>
          )}
          {appointment.specialty && (
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase">Especialidad</p>
              <p className="text-sm font-semibold text-slate-900">{appointment.specialty.name}</p>
            </div>
          )}
        </div>

        {appointment.reason && (
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500 uppercase">Motivo</p>
            <p className="text-sm text-slate-700">{appointment.reason}</p>
          </div>
        )}
        {appointment.notes && (
          <div className="mt-3">
            <p className="text-xs font-medium text-slate-500 uppercase">Notas</p>
            <p className="text-sm text-slate-700">{appointment.notes}</p>
          </div>
        )}
        {appointment.cancellationReason && (
          <div className="mt-3">
            <p className="text-xs font-medium text-red-500 uppercase">Motivo de cancelación</p>
            <p className="text-sm text-red-600">{appointment.cancellationReason}</p>
          </div>
        )}
      </Card>

      {/* Actions */}
      {transitions.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Acciones de estado</h3>
          <div className="flex flex-wrap gap-2">
            {transitions.map((toStatus) => {
              if (toStatus === "RESCHEDULED") {
                return (
                  <Button key={toStatus} variant="secondary" size="sm" onClick={() => setShowReschedule(!showReschedule)} disabled={loading}>
                    {ACTION_LABELS[toStatus] ?? toStatus}
                  </Button>
                );
              }
              if (toStatus === "CANCELLED_BY_CLINIC" || toStatus === "CANCELLED_BY_PATIENT") {
                return (
                  <Button key={toStatus} variant="danger" size="sm" onClick={() => setShowCancel(showCancel === toStatus ? null : toStatus)} disabled={loading}>
                    {ACTION_LABELS[toStatus] ?? toStatus}
                  </Button>
                );
              }
              return (
                <Button
                  key={toStatus}
                  variant={toStatus === "COMPLETED" ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => handleStatusChange(toStatus)}
                  disabled={loading}
                >
                  {ACTION_LABELS[toStatus] ?? toStatus}
                </Button>
              );
            })}
          </div>

          {/* Cancel form */}
          {showCancel && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <p className="text-sm font-medium text-slate-700 mb-2">Motivo de cancelación:</p>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Motivo de cancelación..."
              />
              <div className="flex gap-2 mt-2">
                <Button variant="danger" size="sm" onClick={() => handleStatusChange(showCancel, cancelReason)} loading={loading}>
                  Confirmar cancelación
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setShowCancel(null); setCancelReason(""); }}>
                  Volver
                </Button>
              </div>
            </div>
          )}

          {/* Reschedule form */}
          {showReschedule && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <p className="text-sm font-medium text-slate-700 mb-2">Nueva fecha y hora:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Motivo (opcional)"
                />
              </div>
              <div className="flex gap-2 mt-2">
                <Button variant="primary" size="sm" onClick={handleReschedule} loading={loading} disabled={!rescheduleDate}>
                  Reprogramar
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setShowReschedule(false); setRescheduleDate(""); }}>
                  Volver
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Status history */}
      {(appointment.statusHistory ?? []).length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Historial de estados</h3>
          <div className="space-y-2">
            {(appointment.statusHistory ?? []).map((h) => {
              const hInfo = STATUS_CONFIG[h.toStatus] ?? { label: h.toStatus, tone: "slate" as const };
              return (
                <div key={h.id} className="flex items-center gap-2 text-sm">
                  <Badge tone={hInfo.tone}>{hInfo.label}</Badge>
                  {h.reason && <span className="text-slate-500">— {h.reason}</span>}
                  <span className="ml-auto text-xs text-slate-400">{new Date(h.createdAt).toLocaleString("es-ES")}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Bottom actions */}
      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => router.back()}>← Volver</Button>
        <Button variant="secondary" onClick={() => router.push(`/agenda/${appointment.id}/editar`)}>
          Editar cita
        </Button>
      </div>
    </div>
  );
}
