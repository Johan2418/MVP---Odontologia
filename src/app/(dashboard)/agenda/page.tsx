import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { AgendaContent } from "@/components/appointments/agenda-content";

export const metadata = {
  title: "Agenda — Clínica Dental",
};

export default function AgendaPage() {
  return (
    <div>
      <PageHeader
        title="Agenda"
        description="Calendario de citas por día y semana"
      />
      <Suspense fallback={<div className="p-6">Cargando agenda...</div>}>
        <AgendaContent />
      </Suspense>
    </div>
  );
}
