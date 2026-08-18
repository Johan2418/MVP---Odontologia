import { requirePermission } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default async function PacientesPage() {
  await requirePermission("patients");
  return (
    <ModulePlaceholder
      title="Pacientes"
      description="Registro y gestión completa de pacientes."
      planned={[
        "Listado con búsqueda, filtros, ordenamiento y paginación",
        "Registro con datos personales, contacto y representante",
        "Perfil con pestañas: resumen, historia clínica, odontograma, citas, tratamientos",
        "Antecedentes, alergias, medicamentos y hábitos",
        "Alertas médicas y saldo pendiente en la cabecera",
      ]}
    />
  );
}
