import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuditoriaPage() {
  const user = await requirePermission("audit");

  const logs = await prisma.auditLog.findMany({
    where: { clinicId: user.clinicId },
    include: { user: { select: { fullName: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <PageHeader
        title="Auditoría"
        description="Bitácora de acciones importantes del sistema. Los registros no pueden modificarse."
        breadcrumbs={[{ label: "Administración" }, { label: "Auditoría" }]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Últimos 100 eventos</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Fecha y hora</TH>
                <TH>Usuario</TH>
                <TH>Acción</TH>
                <TH>Entidad</TH>
                <TH>ID</TH>
              </TR>
            </THead>
            <TBody>
              {logs.map((log) => (
                <TR key={log.id}>
                  <TD className="whitespace-nowrap">{formatDateTime(log.createdAt)}</TD>
                  <TD>{log.user?.fullName ?? "—"}</TD>
                  <TD>
                    <Badge tone="slate" className="font-mono">
                      {log.action}
                    </Badge>
                  </TD>
                  <TD>{log.entity}</TD>
                  <TD className="font-mono text-xs text-slate-500">{log.entityId ? log.entityId.slice(0, 12) : "—"}</TD>
                </TR>
              ))}
              {logs.length === 0 && (
                <TR>
                  <TD colSpan={5} className="py-10 text-center text-slate-500">
                    Aún no hay eventos registrados.
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
