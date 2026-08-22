"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { transitionAppointmentStatusAction, rescheduleAppointmentAction } from "@/server/actions/appointment.actions";
import { STATUS_CONFIG, VALID_TRANSITIONS, ACTION_LABELS, formatTime } from "./calendar-utils";
import type { CalendarAppointment } from "./types";

interface Props {
  appointment: CalendarAppointment;
  onClose: () => void;
  onUpdate: () => void;
}

export function AppointmentDetail({ appointment, onClose, onUpdate }: Props) {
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
        onUpdate();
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
        onUpdate();
        setShowReschedule(false);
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
    <div className="bg-white rounded-lg shadow-lg border border-slate-200 p-6 space-y-4">
      {error && <Alert kind="error">{error}</Alert>}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            {appointment.patient.firstName} {appointment.patient.lastName}
          </h3>
          <p className="text-sm text-slate-500">
            Historia: {appointment.patient.historyNumber} | Tel: {appointment.patient.phone ?? "—"}
          </p>
        </div>
        <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-slate-500">Fecha:</span>{" "}
          <span className="font-medium">{start.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
        </div>
        <div>
          <span className="text-slate-500">Horario:</span>{" "}
          <span className="font-medium">{formatTime(start)} — {formatTime(end)} ({appointment.durationMinutes} min)</span>
        </div>
        <div>
          <span className="text-slate-500">Profesional:</span>{" "}
          <span className="font-medium">{appointment.professional.firstName} {appointment.professional.lastName}</span>
        </div>
        <div>
          <span className="text-slate-500">Tipo:</span>{" "}
          <span className="font-medium">{appointment.appointmentType?.name ?? "Consulta"}</span>
        </div>
        {appointment.office && (
          <div>
            <span className="text-slate-500">Consultorio:</span>{" "}
            <span className="font-medium">{appointment.office.name}</span>
          </div>
        )}
        {appointment.reason && (
          <div className="col-span-2">
            <span className="text-slate-500">Motivo:</span>{" "}
            <span className="font-medium">{appointment.reason}</span>
          </div>
        )}
        {appointment.notes && (
          <div className="col-span-2">
            <span className="text-slate-500">Notas:</span>{" "}
            <span className="font-medium">{appointment.notes}</span>
          </div>
        )}
      </div>

      {/* Status Actions */}
      {transitions.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <p className="text-sm font-medium text-slate-700 mb-2">Acciones:</p>
          <div className="flex flex-wrap gap-2">
            {transitions.map((toStatus) => {
              if (toStatus === "RESCHEDULED") {
                return (
                  <Button
                    key={toStatus}
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowReschedule(!showReschedule)}
                    disabled={loading}
                  >
                    {ACTION_LABELS[toStatus] ?? toStatus}
                  </Button>
                );
              }
              if (toStatus === "CANCELLED_BY_CLINIC" || toStatus === "CANCELLED_BY_PATIENT") {
                return (
                  <Button
                    key={toStatus}
                    variant="danger"
                    size="sm"
                    onClick={() => setShowCancel(showCancel === toStatus ? null : toStatus)}
                    disabled={loading}
                  >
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
        </div>
      )}

      {/* Cancel form */}
      {showCancel && (
        <div className="border-t border-slate-200 pt-4">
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
        <div className="border-t border-slate-200 pt-4">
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

      {/* Status History */}
      {(appointment.statusHistory ?? []).length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <p className="text-sm font-medium text-slate-700 mb-2">Historial de estados:</p>
          <div className="space-y-1">
            {(appointment.statusHistory ?? []).map((h) => {
              const hInfo = STATUS_CONFIG[h.toStatus] ?? { label: h.toStatus, tone: "slate" as const };
              return (
                <div key={h.id} className="flex items-center gap-2 text-xs text-slate-500">
                  <Badge tone={hInfo.tone}>{hInfo.label}</Badge>
                  {h.reason && <span>— {h.reason}</span>}
                  <span className="ml-auto">{new Date(h.createdAt).toLocaleString("es-ES")}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Edit button */}
      <div className="border-t border-slate-200 pt-4 flex justify-between">
        <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
        <Button variant="secondary" size="sm" onClick={() => router.push(`/agenda/${appointment.id}/editar`)}>
          Editar cita
        </Button>
      </div>
    </div>
  );
}
