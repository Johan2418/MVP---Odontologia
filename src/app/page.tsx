import Link from "next/link";
import {
  CalendarDays,
  CalendarPlus,
  Clock,
  DollarSign,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getDashboardData } from "@/server/services/dashboard.service";
import { Badge, appointmentStatusTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMoney, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData(user.clinicId);

  const todayCounts = {
    total: data.appointmentsToday.length,
    completed: data.appointmentsToday.filter((a) => a.status === "COMPLETED").length,
    cancelled: data.appointmentsToday.filter((a) => a.status.startsWith("CANCELLED") || a.status === "RESCHEDULED").length,
    noShow: data.appointmentsToday.filter((a) => a.status === "NO_SHOW").length,
    pending: data.appointmentsToday.filter((a) =>
      ["SCHEDULED", "PENDING_CONFIRMATION", "CONFIRMED", "PATIENT_ARRIVED", "IN_PROGRESS"].includes(a.status),
    ).length,
  };

  const stats = [
    {
      label: "Citas de hoy",
      value: String(todayCounts.total),
      sub: `${todayCounts.pending} pendientes · ${todayCounts.completed} completadas`,
      icon: CalendarDays,
      href: can(user, "appointments") ? "/agenda" : undefined,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "Ingresos de hoy",
      value: formatMoney(data.paymentsToday),
      sub: "Pagos registrados hoy",
      icon: DollarSign,
      href: can(user, "cashier") ? "/caja" : undefined,
      accent: "bg-teal-50 text-teal-600",
    },
    {
      label: "Pendiente por cobrar",
      value: formatMoney(data.pendingBalance),
      sub: `${data.chargesPendingCount} cuentas con saldo`,
      icon: Wallet,
      href: can(user, "cashier") ? "/caja" : undefined,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      label: "Pacientes del mes",
      value: String(data.patientsThisMonth),
      sub: `${data.totalPatients} registrados en total`,
      icon: TrendingUp,
      href: can(user, "patients") ? "/pacientes" : undefined,
      accent: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Resumen del día y accesos rápidos.</p>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const inner = (
            <>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.accent}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <p className="text-2xl font-semibold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{stat.sub}</p>
              </div>
            </>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href} className="block">
              <Card className="h-full transition-shadow hover:shadow-md">{inner}</Card>
            </Link>
          ) : (
            <Card key={stat.label}>{inner}</Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Agenda de hoy */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Agenda de hoy</CardTitle>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {data.appointmentsToday.length} citas
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {data.appointmentsToday.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Sin citas para hoy"
                  description="No hay citas programadas para el día de hoy."
                  action={
                    can(user, "appointments") ? (
                      <Link
                        href="/agenda"
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-medium text-white hover:bg-teal-700"
                      >
                        <CalendarPlus className="h-4 w-4" /> Programar cita
                      </Link>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.appointmentsToday.map((appt) => (
                  <li key={appt.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="w-16 shrink-0 text-sm font-semibold text-slate-700">
                      {formatTime(appt.startAt)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {appt.patient.firstName} {appt.patient.lastName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {appt.professional.firstName} {appt.professional.lastName}
                        {appt.reason ? ` · ${appt.reason}` : ""}
                      </p>
                    </div>
                    <Badge tone={appointmentStatusTone[appt.status] ?? "slate"}>
                      {statusLabel(appt.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Próximas citas */}
        <Card>
          <CardHeader>
            <CardTitle>Próximas citas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.upcomingAppointments.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No hay próximas citas programadas.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.upcomingAppointments.map((appt) => (
                  <li key={appt.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {appt.patient.firstName} {appt.patient.lastName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Intl.DateTimeFormat("es", { day: "2-digit", month: "short" }).format(appt.startAt)} ·{" "}
                        {formatTime(appt.startAt)}
                      </p>
                    </div>
                    <Badge tone={appointmentStatusTone[appt.status] ?? "slate"}>{statusLabel(appt.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Accesos rápidos */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Accesos rápidos</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <QuickLink href={can(user, "appointments") ? "/agenda" : undefined} icon={CalendarPlus} label="Nueva cita" />
          <QuickLink href={can(user, "patients") ? "/pacientes/nuevo" : undefined} icon={UserPlus} label="Nuevo paciente" />
          <QuickLink href={can(user, "patients") ? "/pacientes" : undefined} icon={Users} label="Buscar paciente" />
          <QuickLink href={can(user, "appointments") ? "/agenda" : undefined} icon={CalendarDays} label="Agenda" />
          <QuickLink href={can(user, "cashier") ? "/caja" : undefined} icon={Wallet} label="Cobrar tratamiento" />
          <QuickLink href={can(user, "clinical") ? "/pacientes" : undefined} icon={Clock} label="Historia clínica" />
        </div>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
}: {
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  const content = (
    <>
      <Icon className="h-5 w-5 text-teal-600" aria-hidden="true" />
      <span className="text-sm font-medium text-slate-700">{label}</span>
    </>
  );
  const classes = "flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition-colors hover:border-teal-300 hover:bg-teal-50/50";
  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={`${classes} opacity-50`}>{content}</div>
  );
}

const statusLabels: Record<string, string> = {
  SCHEDULED: "Programada",
  PENDING_CONFIRMATION: "Por confirmar",
  CONFIRMED: "Confirmada",
  PATIENT_ARRIVED: "Llegó",
  IN_PROGRESS: "En atención",
  COMPLETED: "Completada",
  CANCELLED_BY_PATIENT: "Cancelada (paciente)",
  CANCELLED_BY_CLINIC: "Cancelada (clínica)",
  RESCHEDULED: "Reprogramada",
  NO_SHOW: "No asistió",
};

function statusLabel(status: string): string {
  return statusLabels[status] ?? status;
}
