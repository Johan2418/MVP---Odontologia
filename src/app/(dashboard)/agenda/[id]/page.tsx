import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { AppointmentDetailView } from "@/components/appointments/appointment-detail-view";
import { getAppointment } from "@/server/services/appointments.service";
import { requireUser } from "@/lib/auth";

export const metadata = {
  title: "Detalle de Cita — Clínica Dental",
};

async function AppointmentData({ id }: { id: string }) {
  const user = await requireUser();
  let appointment;
  try {
    appointment = await getAppointment(user.clinicId, id);
  } catch {
    notFound();
  }

  return (
    <AppointmentDetailView
      appointment={{
        ...appointment,
        startAt: appointment.startAt.toISOString(),
        endAt: appointment.endAt.toISOString(),
        statusHistory: appointment.statusHistory.map((h) => ({
          ...h,
          createdAt: h.createdAt.toISOString(),
        })),
      }}
    />
  );
}

export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div>
      <PageHeader
        title="Detalle de Cita"
        actions={
          <Link href="/agenda" className="text-sm text-slate-600 hover:text-teal-600">
            ← Volver a agenda
          </Link>
        }
      />
      <Suspense fallback={<div className="p-6">Cargando cita...</div>}>
        <AppointmentData id={id} />
      </Suspense>
    </div>
  );
}
