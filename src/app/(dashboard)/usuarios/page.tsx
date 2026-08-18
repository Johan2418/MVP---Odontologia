import Link from "next/link";
import { Plus, UserRound } from "lucide-react";

import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const user = await requirePermission("users");

  const users = await prisma.user.findMany({
    where: { clinicId: user.clinicId, deletedAt: null },
    include: { roles: { include: { role: true } }, professional: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Usuarios"
        description="Cuentas del personal y sus roles."
        breadcrumbs={[{ label: "Administración" }, { label: "Usuarios" }]}
        actions={
          <Link
            href="/usuarios/nuevo"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> Nuevo usuario
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{users.length} usuarios</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Usuario</TH>
                <TH>Correo</TH>
                <TH>Rol</TH>
                <TH>Profesional</TH>
                <TH>Estado</TH>
              </TR>
            </THead>
            <TBody>
              {users.map((u) => (
                <TR key={u.id}>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                        <UserRound className="h-4 w-4" />
                      </span>
                      <span className="font-medium text-slate-900">{u.fullName}</span>
                    </div>
                  </TD>
                  <TD>{u.email}</TD>
                  <TD>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge key={r.roleId} tone={r.role.code === "ADMIN" ? "purple" : "teal"}>
                          {r.role.name}
                        </Badge>
                      ))}
                    </div>
                  </TD>
                  <TD>
                    {u.professional ? (
                      <span>
                        {u.professional.firstName} {u.professional.lastName}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </TD>
                  <TD>
                    <Badge tone={u.active ? "green" : "slate"}>{u.active ? "Activo" : "Inactivo"}</Badge>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
