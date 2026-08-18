"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, KeyRound, LogOut, UserCircle2 } from "lucide-react";

import { useToast } from "@/components/ui/toast";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function UserMenu({
  fullName,
  roles,
}: {
  fullName: string;
  roles: { name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const { error: toastError } = useToast();

  async function handleLogout() {
    setLoggingOut(true);
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      router.push("/login");
    } else {
      setLoggingOut(false);
      toastError("No se pudo cerrar la sesión. Intente nuevamente.");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-xs font-semibold text-white">
          {initials(fullName)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-[140px] truncate text-sm font-medium text-slate-800">{fullName}</span>
          <span className="block text-xs text-slate-500">{roles.map((r) => r.name).join(", ")}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
          <div role="menu" className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-medium text-slate-800">{fullName}</p>
              <p className="text-xs text-slate-500">{roles.map((r) => r.name).join(", ")}</p>
            </div>
            <a
              href="/configuracion"
              role="menuitem"
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <UserCircle2 className="h-4 w-4 text-slate-400" aria-hidden="true" /> Mi cuenta
            </a>
            <a
              href="/configuracion/cuenta"
              role="menuitem"
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <KeyRound className="h-4 w-4 text-slate-400" aria-hidden="true" /> Cambiar contraseña
            </a>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
            </button>
          </div>
        </>
      )}
    </div>
  );
}
