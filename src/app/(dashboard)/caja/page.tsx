import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { CashierClient } from "@/components/cashier/cashier-client";
import { getCashSummary, listPayments, listPaymentMethods } from "@/server/services/finance.service";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Caja y Finanzas",
};

export default async function CajaPage() {
  const user = await requirePermission("cashier", "view");

  const [summary, rawPayments, methods, patients] = await Promise.all([
    getCashSummary(user.clinicId),
    listPayments(user.clinicId),
    listPaymentMethods(user.clinicId),
    prisma.patient.findMany({
      where: { clinicId: user.clinicId, active: true },
      select: { id: true, firstName: true, lastName: true, historyNumber: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  // Serialize Decimal fields to plain numbers for client component
  const payments = JSON.parse(JSON.stringify(rawPayments));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Caja y Cobros"
        description="Apertura y cierre diario, recaudación, comprobantes correlativos y arqueo."
        breadcrumbs={[{ label: "Caja" }]}
      />

      <CashierClient
        summary={summary}
        payments={payments}
        patients={patients}
        methods={methods}
      />
    </div>
  );
}

