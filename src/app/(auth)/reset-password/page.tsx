import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/auth/password-forms";
import { ToothLogo } from "@/components/layout/brand";

export const metadata: Metadata = { title: "Restablecer contraseña" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <ToothLogo className="h-8 w-8" />
          </span>
          <h1 className="text-xl font-semibold text-white">Nueva contraseña</h1>
        </div>
        <div className="rounded-2xl border border-slate-700/60 bg-white p-6 shadow-2xl sm:p-8">
          {token ? (
            <ResetPasswordForm token={token} />
          ) : (
            <p className="text-sm text-slate-600">
              El enlace de recuperación no es válido. Solicite uno nuevo.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
