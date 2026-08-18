import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requirePermission } from "@/lib/auth";
import { listProfessionals, listRoles } from "@/server/services/users.service";
import { CreateUserForm } from "@/components/admin/create-user-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";

export const dynamic = "force-dynamic";

export default async function NuevoUsuarioPage() {
  const user = await requirePermission("users", "create");
  const [roles, professionals] = await Promise.all([
    listRoles(),
    listProfessionals(user.clinicId),
  ]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Nuevo usuario"
        description="Cree una cuenta para el personal de la clínica."
        breadcrumbs={[
          { label: "Administración" },
          { label: "Usuarios", href: "/usuarios" },
          { label: "Nuevo usuario" },
        ]}
        actions={
          <Link
            href="/usuarios"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" /> Volver
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Datos de la cuenta</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateUserForm roles={roles.map((r) => ({ id: r.id, code: r.code, name: r.name }))} professionals={professionals.map((p) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName }))} />
        </CardContent>
      </Card>
    </div>
  );
}
