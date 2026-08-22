import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  Stethoscope,
  FileText,
  Users,
  Wallet,
} from "lucide-react";

import { can, type SessionUser } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { ToothLogo } from "@/components/layout/brand";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  module: Parameters<typeof can>[1];
  section: "main" | "admin";
}

const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, module: "dashboard", section: "main" },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, module: "appointments", section: "main" },
  { href: "/pacientes", label: "Pacientes", icon: Users, module: "patients", section: "main" },
  { href: "/historial-clinico", label: "Historial Clínico", icon: FileText, module: "clinical", section: "main" },
  { href: "/tratamientos", label: "Tratamientos", icon: Stethoscope, module: "treatments", section: "main" },
  { href: "/caja", label: "Caja", icon: Wallet, module: "cashier", section: "main" },
  { href: "/inventario", label: "Inventario", icon: Package, module: "inventory", section: "main" },
  { href: "/reportes", label: "Reportes", icon: BarChart3, module: "reports", section: "main" },
  { href: "/usuarios", label: "Usuarios", icon: Users, module: "users", section: "admin" },
  { href: "/auditoria", label: "Auditoría", icon: ShieldCheck, module: "audit", section: "admin" },
  { href: "/configuracion", label: "Configuración", icon: Settings, module: "settings", section: "admin" },
];

export function Sidebar({ user }: { user: SessionUser }) {
  const main = NAV.filter((item) => item.section === "main" && can(user, item.module));
  const admin = NAV.filter((item) => item.section === "admin" && can(user, item.module));

  return (
    <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-800 bg-slate-900 lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
          <ToothLogo />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">Clínica Dental</p>
          <p className="text-[11px] text-slate-400">Sistema de gestión</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Navegación principal">
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Principal</p>
          <ul className="space-y-0.5">
            {main.map((item) => (
              <SidebarLink key={item.href} item={item} />
            ))}
          </ul>
        </div>
        {admin.length > 0 && (
          <div>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Administración</p>
            <ul className="space-y-0.5">
              {admin.map((item) => (
                <SidebarLink key={item.href} item={item} />
              ))}
            </ul>
          </div>
        )}
      </nav>

      <div className="border-t border-slate-800 px-5 py-4">
        <p className="text-[11px] text-slate-500">© {new Date().getFullYear()} Clínica Dental</p>
      </div>
    </aside>
  );
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors",
          "hover:bg-slate-800 hover:text-white",
        )}
      >
        <Icon className="h-4.5 w-4.5 shrink-0 text-slate-400" aria-hidden="true" />
        {item.label}
      </Link>
    </li>
  );
}
