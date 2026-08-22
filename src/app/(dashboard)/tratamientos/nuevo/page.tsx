import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { TreatmentPlanForm } from "@/components/treatments/treatment-plan-form";

export const metadata = {
  title: "Nuevo Plan de Tratamiento — Clínica Dental",
};

export default function NewTreatmentPlanPage() {
  return (
    <div>
      <PageHeader
        title="Nuevo Plan de Tratamiento"
        description="Crear un plan de tratamiento para un paciente"
        actions={<Link href="/tratamientos" className="text-sm text-slate-600 hover:text-teal-600">← Volver</Link>}
      />
      <TreatmentPlanForm />
    </div>
  );
}
