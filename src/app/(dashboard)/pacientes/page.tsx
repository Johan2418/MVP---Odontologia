import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PatientsList } from "@/components/patients/patients-list";

export const metadata = {
  title: "Pacientes — Clínica Dental",
};

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default function PatientsPage({ searchParams }: Props) {
  return (
    <div>
      <PageHeader
        title="Pacientes"
        description="Gestión de pacientes de la clínica"
        actions={
          <Link href="/pacientes/nuevo">
            <Button>Nuevo Paciente</Button>
          </Link>
        }
      />
      <Suspense fallback={<div className="p-6">Cargando...</div>}>
        <PatientsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
