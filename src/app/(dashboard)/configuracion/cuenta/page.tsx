import type { Metadata } from "next";

import { requireUser } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function CuentaPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Mi cuenta"
        description={`Sesión de ${user.fullName} (${user.email}).`}
        breadcrumbs={[{ label: "Configuración", href: "/configuracion" }, { label: "Mi cuenta" }]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Cambiar contraseña</CardTitle>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
