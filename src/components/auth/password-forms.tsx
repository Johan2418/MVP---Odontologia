"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  requestResetAction,
  resetPasswordAction,
} from "@/server/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState = { ok: false, message: "" };

export function RequestResetForm() {
  const [state, formAction, pending] = useActionState(requestResetAction, initialState);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state.ok && state.message ? (
        <Alert kind="success">{state.message}</Alert>
      ) : (
        <>
          {!state.ok && state.message && <Alert kind="error">{state.message}</Alert>}
          <Field label="Correo electrónico" htmlFor="email" error={state.errors?.email?.[0]}>
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="correo@clinica.com" required />
          </Field>
          <Button type="submit" className="w-full" loading={pending}>
            Enviar enlace de recuperación
          </Button>
        </>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-teal-700 hover:text-teal-800">
          Volver al inicio de sesión
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state.ok && state.message ? (
        <Alert kind="success">
          {state.message}
          <p className="mt-2">
            <Link href="/login" className="font-semibold text-teal-700 underline">
              Iniciar sesión
            </Link>
          </p>
        </Alert>
      ) : (
        <>
          {!state.ok && state.message && <Alert kind="error">{state.message}</Alert>}
          <input type="hidden" name="token" value={token} />
          <Field label="Nueva contraseña" htmlFor="newPassword" error={state.errors?.newPassword?.[0]}>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              required
              minLength={8}
            />
          </Field>
          <Field label="Confirmar contraseña" htmlFor="confirmPassword" error={state.errors?.confirmPassword?.[0]}>
            <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
          </Field>
          <Button type="submit" className="w-full" loading={pending}>
            Restablecer contraseña
          </Button>
        </>
      )}
    </form>
  );
}
