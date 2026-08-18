import { Bell, Menu, Search } from "lucide-react";

import { UserMenu } from "@/components/layout/user-menu";
import type { SessionUser } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";

export function Topbar({
  user,
  onOpenMobileNav,
}: {
  user: SessionUser;
  onOpenMobileNav?: () => void;
}) {
  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-6">
      {onOpenMobileNav && (
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      <form action="/pacientes" className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          name="q"
          placeholder="Buscar paciente, historia, cita..."
          aria-label="Búsqueda global"
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />
      </form>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden text-sm text-slate-500 xl:block">{formatDate(new Date())}</span>
        <button
          type="button"
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Notificaciones"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-teal-500" aria-hidden="true" />
        </button>
        <UserMenu fullName={user.fullName} roles={user.roles} />
      </div>
    </header>
  );
}
