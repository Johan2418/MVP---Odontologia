import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { TreatmentPlansList } from "@/components/treatments/treatment-plans-list";

export const metadata = {
  title: "Tratamientos — Clínica Dental",
};

export default function TreatmentsPage() {
  return (
    <div>
      <PageHeader
        title="Tratamientos"
        description="Planes de tratamiento y catálogo de procedimientos"
        actions={
          <div className="flex gap-2">
            <Link href="/tratamientos/catalogo" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              Catálogo
            </Link>
            <Link href="/tratamientos/nuevo" className="inline-flex items-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors">
              + Nuevo plan
            </Link>
          </div>
        }
      />
      <TreatmentPlansList />
    </div>
  );
}
