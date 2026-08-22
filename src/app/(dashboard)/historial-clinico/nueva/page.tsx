import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ConsultationForm } from "@/components/consultations/consultation-form";

export const metadata = {
  title: "Nueva Consulta — Clínica Dental",
};

export default function NewConsultationPage() {
  return (
    <div>
      <PageHeader
        title="Nueva Consulta"
        description="Registrar una nueva consulta clínica"
        actions={
          <Link href="/historial-clinico" className="text-sm text-slate-600 hover:text-teal-600">
            ← Volver al historial
          </Link>
        }
      />
      <Suspense fallback={<div className="p-6">Cargando formulario...</div>}>
        <ConsultationForm />
      </Suspense>
    </div>
  );
}
