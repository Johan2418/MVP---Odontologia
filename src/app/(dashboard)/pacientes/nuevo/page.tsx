import { PageHeader } from "@/components/layout/page-header";
import { PatientForm } from "@/components/patients/patient-form";

export const metadata = {
  title: "Nuevo Paciente — Clínica Dental",
};

export default function NewPatientPage() {
  return (
    <div>
      <PageHeader
        title="Nuevo Paciente"
        description="Registrar un nuevo paciente en el sistema"
      />
      <PatientForm mode="create" />
    </div>
  );
}
