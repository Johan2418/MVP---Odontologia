import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { TreatmentPlanDetail } from "@/components/treatments/treatment-plan-detail";
import { getTreatmentPlan } from "@/server/services/treatments.service";
import { requireUser } from "@/lib/auth";

export const metadata = {
  title: "Detalle del Plan — Clínica Dental",
};

async function PlanData({ id }: { id: string }) {
  const user = await requireUser();
  let plan;
  try {
    plan = await getTreatmentPlan(user.clinicId, id);
  } catch {
    notFound();
  }

  return (
    <TreatmentPlanDetail
      plan={{
        ...plan,
        date: plan.date.toISOString(),
        items: plan.items.map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          discount: Number(i.discount),
          subtotal: Number(i.subtotal),
        })),
      }}
    />
  );
}

export default async function TreatmentPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div>
      <PageHeader
        title="Plan de Tratamiento"
        actions={<Link href="/tratamientos" className="text-sm text-slate-600 hover:text-teal-600">← Volver</Link>}
      />
      <Suspense fallback={<div className="p-6">Cargando plan...</div>}>
        <PlanData id={id} />
      </Suspense>
    </div>
  );
}
