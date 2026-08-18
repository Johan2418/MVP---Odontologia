import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requirePermission } from "@/lib/auth";
import { CATALOGS, listCatalog, type CatalogKey } from "@/server/services/catalogs.service";
import { CatalogForm, CatalogToggle } from "@/components/admin/catalog-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const user = await requirePermission("settings");
  const { key } = await params;

  const config = CATALOGS.find((c) => c.key === key);
  if (!config) {
    return (
      <div>
        <p className="text-sm text-slate-500">Catálogo no válido.</p>
        <Link href="/configuracion" className="text-sm font-medium text-teal-700">
          Volver a configuración
        </Link>
      </div>
    );
  }

  const items = await listCatalog(user.clinicId, key as CatalogKey);

  return (
    <div>
      <PageHeader
        title={config.label}
        description="Elementos configurables del sistema."
        breadcrumbs={[
          { label: "Administración" },
          { label: "Configuración", href: "/configuracion" },
          { label: config.label },
        ]}
        actions={
          <Link
            href="/configuracion"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" /> Volver
          </Link>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Agregar elemento</CardTitle>
          </CardHeader>
          <CardContent>
            <CatalogForm
              catalogKey={config.key}
              options={{
                hasCode: config.hasCode,
                hasColor: config.hasColor,
                hasPrice: config.hasPrice,
                hasDuration: config.hasDuration,
                hasCategory: config.hasCategory,
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{items.length} elementos</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <THead>
                <TR>
                  <TH>Nombre</TH>
                  {config.hasCode && <TH>Código</TH>}
                  {config.hasColor && <TH>Color</TH>}
                  {config.hasPrice && <TH>Precio</TH>}
                  {config.hasDuration && <TH>Duración</TH>}
                  <TH>Estado</TH>
                  <TH className="text-right">Acción</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((item) => (
                  <TR key={item.id} className={item.active ? "" : "opacity-60"}>
                    <TD className="font-medium text-slate-900">{item.name}</TD>
                    {config.hasCode && <TD className="font-mono text-xs">{item.code}</TD>}
                    {config.hasColor && (
                      <TD>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-4 w-4 rounded-full border border-slate-200" style={{ backgroundColor: item.color ?? "#94a3b8" }} aria-hidden="true" />
                          {item.color}
                        </span>
                      </TD>
                    )}
                    {config.hasPrice && <TD>{formatMoney(item.price as number)}</TD>}
                    {config.hasDuration && <TD>{item.durationMinutes} min</TD>}
                    <TD>
                      <Badge tone={item.active ? "green" : "slate"}>{item.active ? "Activo" : "Inactivo"}</Badge>
                    </TD>
                    <TD className="text-right">
                      <CatalogToggle id={item.id} active={item.active} catalogKey={config.key} />
                    </TD>
                  </TR>
                ))}
                {items.length === 0 && (
                  <TR>
                    <TD colSpan={6} className="py-10 text-center text-slate-500">
                      No hay elementos. Agregue el primero arriba.
                    </TD>
                  </TR>
                )}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
