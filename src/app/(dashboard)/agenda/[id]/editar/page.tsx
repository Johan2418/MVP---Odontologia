import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { AppointmentForm } from "@/components/appointments/appointment-form";
import { getAppointment } from "@/server/services/appointments.service";
import { requireUser } from "@/lib/auth";

export const metadata = {
  title: "Editar Cita — Clínica Dental",
};

async function EditAppointmentData({ id }: { id: string }) {
  const user = await requireUser();
  let appointment;
  try {
    appointment = await getAppointment(user.clinicId, id);
  } catch {
    notFound();
  }

  return (
    <AppointmentForm
      mode="edit"
      appointment={{
        id: appointment.id,
        patientId: appointment.patientId,
        professionalId: appointment.professionalId,
        appointmentTypeId: appointment.appointmentTypeId,
        specialtyId: appointment.specialtyId,
        officeId: appointment.officeId,
        startAt: appointment.startAt.toISOString(),
        durationMinutes: appointment.durationMinutes,
        reason: appointment.reason,
        notes: appointment.notes,
        origin: appointment.origin,
      }}
    />
  );
}

export default async function EditAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div>
      <PageHeader
        title="Editar Cita"
        description="Modificar los datos de la cita"
        actions={
          <Link href="/agenda" className="text-sm text-slate-600 hover:text-teal-600">
            ← Volver a agenda
          </Link>
        }
      />
      <Suspense fallback={<div className="p-6">Cargando cita...</div>}>
        <EditAppointmentData id={id} />
      </Suspense>
    </div>
  );
}
