import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { PatientProfile } from "@/components/patients/patient-profile";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: user.clinicId },
    select: { firstName: true, lastName: true },
  });
  return {
    title: patient ? `${patient.firstName} ${patient.lastName} — Paciente` : "Paciente",
  };
}

export default async function PatientPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: user.clinicId },
    select: { id: true, firstName: true, lastName: true },
  });

  if (!patient) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title={`${patient.firstName} ${patient.lastName}`}
        description="Perfil del paciente"
        breadcrumbs={[
          { label: "Pacientes", href: "/pacientes" },
          { label: `${patient.firstName} ${patient.lastName}` },
        ]}
      />
      <PatientProfile patientId={id} />
    </div>
  );
}
