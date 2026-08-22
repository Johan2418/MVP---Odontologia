import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { PatientForm } from "@/components/patients/patient-form";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditPatientPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: user.clinicId, deletedAt: null },
  });

  if (!patient) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title={`Editar: ${patient.firstName} ${patient.lastName}`}
        description={`Historia ${patient.historyNumber}`}
        breadcrumbs={[
          { label: "Pacientes", href: "/pacientes" },
          { label: `${patient.firstName} ${patient.lastName}`, href: `/pacientes/${id}` },
          { label: "Editar" },
        ]}
      />
      <PatientForm
        patient={{
          id: patient.id,
          firstName: patient.firstName,
          lastName: patient.lastName,
          documentType: patient.documentType,
          documentNumber: patient.documentNumber,
          birthDate: patient.birthDate,
          sex: patient.sex,
          phone: patient.phone,
          altPhone: patient.altPhone,
          email: patient.email,
          address: patient.address,
          city: patient.city,
          occupation: patient.occupation,
          maritalStatus: patient.maritalStatus,
          emergencyContactName: patient.emergencyContactName,
          emergencyContactPhone: patient.emergencyContactPhone,
          insurer: patient.insurer,
          policyNumber: patient.policyNumber,
          referralSource: patient.referralSource,
          generalObservations: patient.generalObservations,
        }}
        mode="edit"
      />
    </div>
  );
}
