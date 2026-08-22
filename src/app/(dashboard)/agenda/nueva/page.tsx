import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { AppointmentForm } from "@/components/appointments/appointment-form";

export const metadata = {
  title: "Nueva Cita — Clínica Dental",
};

export default function NewAppointmentPage() {
  return (
    <div>
      <PageHeader
        title="Nueva Cita"
        description="Programar una nueva cita para un paciente"
        actions={
          <Link href="/agenda" className="text-sm text-slate-600 hover:text-teal-600">
            ← Volver a agenda
          </Link>
        }
      />
      <Suspense fallback={<div className="p-6">Cargando formulario...</div>}>
        <AppointmentForm />
      </Suspense>
    </div>
  );
}
