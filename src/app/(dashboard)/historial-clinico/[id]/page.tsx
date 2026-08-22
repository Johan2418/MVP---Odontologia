import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { ConsultationDetail } from "@/components/consultations/consultation-detail";
import { getConsultation } from "@/server/services/consultations.service";
import { requireUser } from "@/lib/auth";

export const metadata = {
  title: "Detalle de Consulta — Clínica Dental",
};

async function ConsultationData({ id }: { id: string }) {
  const user = await requireUser();
  let consultation;
  try {
    consultation = await getConsultation(user.clinicId, id);
  } catch {
    notFound();
  }

  return (
    <ConsultationDetail
      consultation={{
        ...consultation,
        date: consultation.date.toISOString(),
        vitalSigns: consultation.vitalSigns ? {
          ...consultation.vitalSigns,
          temperature: consultation.vitalSigns.temperature != null ? Number(consultation.vitalSigns.temperature) : null,
          weight: consultation.vitalSigns.weight != null ? Number(consultation.vitalSigns.weight) : null,
        } : null,
      }}
    />
  );
}

export default async function ConsultationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div>
      <PageHeader
        title="Detalle de Consulta"
        actions={
          <Link href="/historial-clinico" className="text-sm text-slate-600 hover:text-teal-600">
            ← Volver al historial
          </Link>
        }
      />
      <Suspense fallback={<div className="p-6">Cargando consulta...</div>}>
        <ConsultationData id={id} />
      </Suspense>
    </div>
  );
}
