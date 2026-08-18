import { requirePermission } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export default async function CajaPage() {
  await requirePermission("cashier");
  return (
    <ModulePlaceholder
      title="Caja"
      description="Cobros, pagos, saldos y comprobantes."
      planned={[
        "Registro de pagos con pagos parciales y saldos",
        "Métodos de pago configurables",
        "Cuentas pendientes por cobrar",
        "Comprobantes imprimibles",
        "Ingresos por día, semana, mes, odontólogo y tratamiento",
        "Apertura y cierre de caja",
      ]}
    />
  );
}
