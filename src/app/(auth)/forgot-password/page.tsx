import type { Metadata } from "next";

import { RequestResetForm } from "@/components/auth/password-forms";
import { ToothLogo } from "@/components/layout/brand";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <ToothLogo className="h-8 w-8" />
          </span>
          <h1 className="text-xl font-semibold text-white">Recuperar contraseña</h1>
          <p className="text-sm text-slate-400">
            Ingrese el correo de su cuenta y le enviaremos un enlace para restablecerla.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-700/60 bg-white p-6 shadow-2xl sm:p-8">
          <RequestResetForm />
        </div>
      </div>
    </main>
  );
}
