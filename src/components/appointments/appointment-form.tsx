"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { createAppointmentAction, updateAppointmentAction, getAppointmentFormDataAction } from "@/server/actions/appointment.actions";

interface FormData {
  professionals: Array<{ id: string; firstName: string; lastName: string; color: string }>;
  patients: Array<{ id: string; firstName: string; lastName: string; historyNumber: string; phone: string | null }>;
  appointmentTypes: Array<{ id: string; name: string; durationMinutes: number; color: string | null }>;
  offices: Array<{ id: string; name: string }>;
  specialties: Array<{ id: string; name: string }>;
}

interface AppointmentFormProps {
  appointment?: {
    id: string;
    patientId: string;
    professionalId: string;
    appointmentTypeId: string | null;
    specialtyId: string | null;
    officeId: string | null;
    startAt: string;
    durationMinutes: number;
    reason: string | null;
    notes: string | null;
    origin: string;
  };
  defaultDate?: string; // YYYY-MM-DD
  defaultHour?: number;
  mode?: "create" | "edit";
}

export function AppointmentForm({ appointment, defaultDate, defaultHour, mode = "create" }: AppointmentFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formData, setFormData] = useState<FormData | null>(null);
  const [formDataLoading, setFormDataLoading] = useState(true);

  // Default start time
  const defaultStartAt = useMemo(() => {
    if (appointment?.startAt) {
      const d = new Date(appointment.startAt);
      return d.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm
    }
    if (defaultDate && defaultHour !== undefined) {
      return `${defaultDate}T${String(defaultHour).padStart(2, "0")}:00`;
    }
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    return now.toISOString().slice(0, 16);
  }, [appointment, defaultDate, defaultHour]);

  const [form, setForm] = useState({
    patientId: appointment?.patientId ?? "",
    professionalId: appointment?.professionalId ?? "",
    appointmentTypeId: appointment?.appointmentTypeId ?? "",
    specialtyId: appointment?.specialtyId ?? "",
    officeId: appointment?.officeId ?? "",
    startAt: defaultStartAt,
    durationMinutes: appointment?.durationMinutes ?? 30,
    reason: appointment?.reason ?? "",
    notes: appointment?.notes ?? "",
    origin: appointment?.origin ?? "PHONE",
  });

  // Load form data
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await getAppointmentFormDataAction();
      if (!cancelled && result.ok && result.data) {
        setFormData(result.data as FormData);
      }
      if (!cancelled) setFormDataLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: name === "durationMinutes" ? Number(value) : value };
      // Auto-set duration when appointment type changes
      if (name === "appointmentTypeId" && formData) {
        const type = formData.appointmentTypes.find((t) => t.id === value);
        if (type) next.durationMinutes = type.durationMinutes;
      }
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, [name]: [] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      const result = mode === "edit" && appointment
        ? await updateAppointmentAction(appointment.id, form)
        : await createAppointmentAction(form);

      if (result.ok) {
        router.push("/agenda");
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  if (formDataLoading) {
    return <div className="p-6">Cargando formulario...</div>;
  }

  if (!formData) {
    return <Alert kind="error">No se pudieron cargar los datos del formulario</Alert>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Datos de la Cita</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Patient */}
          <Field label="Paciente *" error={fieldErrors.patientId?.[0]}>
            <select
              name="patientId"
              value={form.patientId}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Seleccionar paciente</option>
              {formData.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName}, {p.firstName} — {p.historyNumber}
                </option>
              ))}
            </select>
          </Field>

          {/* Professional */}
          <Field label="Profesional *" error={fieldErrors.professionalId?.[0]}>
            <select
              name="professionalId"
              value={form.professionalId}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Seleccionar profesional</option>
              {formData.professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName}
                </option>
              ))}
            </select>
          </Field>

          {/* Appointment Type */}
          <Field label="Tipo de cita">
            <select
              name="appointmentTypeId"
              value={form.appointmentTypeId}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Seleccionar tipo</option>
              {formData.appointmentTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.durationMinutes} min)
                </option>
              ))}
            </select>
          </Field>

          {/* Office */}
          <Field label="Consultorio">
            <select
              name="officeId"
              value={form.officeId}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Sin consultorio</option>
              {formData.offices.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </Field>

          {/* Specialty */}
          <Field label="Especialidad">
            <select
              name="specialtyId"
              value={form.specialtyId}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Sin especialidad</option>
              {formData.specialties.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>

          {/* Origin */}
          <Field label="Origen">
            <select
              name="origin"
              value={form.origin}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="PHONE">Teléfono</option>
              <option value="WALK_IN">Consulta directa</option>
              <option value="ONLINE">En línea</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="OTHER">Otro</option>
            </select>
          </Field>

          {/* Date & Time */}
          <Field label="Fecha y hora *" error={fieldErrors.startAt?.[0]}>
            <Input
              name="startAt"
              type="datetime-local"
              value={form.startAt}
              onChange={handleChange}
              required
            />
          </Field>

          {/* Duration */}
          <Field label="Duración (min) *" error={fieldErrors.durationMinutes?.[0]}>
            <Input
              name="durationMinutes"
              type="number"
              min={15}
              max={480}
              step={15}
              value={form.durationMinutes}
              onChange={handleChange}
              required
            />
          </Field>
        </div>

        {/* Reason & Notes */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Motivo de consulta">
            <textarea
              name="reason"
              value={form.reason}
              onChange={handleChange}
              rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="Motivo de la consulta..."
            />
          </Field>
          <Field label="Notas internas">
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="Notas internas..."
            />
          </Field>
        </div>
      </Card>

      {/* Buttons */}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={loading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Guardando..." : mode === "edit" ? "Guardar Cambios" : "Crear Cita"}
        </Button>
      </div>
    </form>
  );
}
