import { requirePermission } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default async function AgendaPage() {
  await requirePermission("appointments");
  return (
    <ModulePlaceholder
      title="Agenda"
      description="Calendario de citas por día, semana y mes."
      planned={[
        "Vistas día / semana / mes",
        "Filtros por odontólogo, especialidad, estado y consultorio",
        "Crear, editar, reprogramar y cancelar citas",
        "Estados: programada, confirmada, llegó, en atención, completada, cancelada, no asistió",
        "Validación de doble reserva y disponibilidad de horarios",
        "Historial de cambios de cada cita",
      ]}
    />
  );
}
