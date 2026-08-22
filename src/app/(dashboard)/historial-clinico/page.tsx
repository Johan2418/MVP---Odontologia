import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ConsultationList } from "@/components/consultations/consultation-list";

export const metadata = {
  title: "Historial Clínico — Clínica Dental",
};

export default function ClinicalHistoryPage() {
  return (
    <div>
      <PageHeader
        title="Historial Clínico"
        description="Consultas, diagnósticos y evolución de pacientes"
        actions={
          <Link href="/historial-clinico/nueva" className="inline-flex items-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors">
            + Nueva consulta
          </Link>
        }
      />
      <ConsultationList />
    </div>
  );
}
