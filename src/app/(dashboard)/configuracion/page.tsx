import Link from "next/link";
import { ChevronRight, Clock3, Layers, Store } from "lucide-react";

import { requirePermission } from "@/lib/auth";
import { getClinic, getSchedule } from "@/server/services/clinic.service";
import { CATALOGS } from "@/server/services/catalogs.service";
import { ClinicInfoForm, ScheduleForm } from "@/components/admin/clinic-forms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";

export const dynamic = "force-dynamic";

export default async function ConfiguracionPage() {
  const user = await requirePermission("settings");
  const [clinic, schedule] = await Promise.all([getClinic(user.clinicId), getSchedule(user.clinicId)]);

  return (
    <div>
      <PageHeader
        title="Configuración"
        description="Información de la clínica, horarios y catálogos del sistema."
        breadcrumbs={[{ label: "Administración" }, { label: "Configuración" }]}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-4 w-4 text-teal-600" aria-hidden="true" /> Información de la clínica
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClinicInfoForm clinic={clinic} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-teal-600" aria-hidden="true" /> Horarios de atención
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScheduleForm workDays={schedule.workDays} openTime={schedule.openTime} closeTime={schedule.closeTime} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-teal-600" aria-hidden="true" /> Catálogos
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-slate-100">
              {CATALOGS.map((catalog) => (
                <li key={catalog.key}>
                  <Link
                    href={`/configuracion/catalogos/${catalog.key}`}
                    className="flex items-center justify-between px-5 py-3 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <span className="font-medium">{catalog.label}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
