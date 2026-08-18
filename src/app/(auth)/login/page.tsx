import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";
import { ToothLogo } from "@/components/layout/brand";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getSessionUser();
  if (user) redirect("/");

  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <ToothLogo className="h-8 w-8" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-white">Clínica Dental</h1>
            <p className="text-sm text-slate-400">Sistema integral de gestión odontológica</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-700/60 bg-white p-6 shadow-2xl sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-slate-500">Ingrese sus credenciales para acceder al sistema.</p>
          <LoginForm next={next} />
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Acceso restringido. Solo personal autorizado de la clínica.
        </p>
      </div>
    </main>
  );
}
