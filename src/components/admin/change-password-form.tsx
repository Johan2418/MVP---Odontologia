"use client";

import { useActionState } from "react";

import { changePasswordAction } from "@/server/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState = { ok: false, message: "" };

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);

  return (
    <form action={formAction} className="max-w-md space-y-4">
      {!state.ok && state.message && <Alert kind="error">{state.message}</Alert>}
      {state.ok && state.message && <Alert kind="success">{state.message}</Alert>}

      <Field label="Contraseña actual" htmlFor="currentPassword" error={state.errors?.currentPassword?.[0]}>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <Field
        label="Nueva contraseña"
        htmlFor="newPassword"
        error={state.errors?.newPassword?.[0]}
        hint="Mínimo 8 caracteres. Al cambiarla, se cerrarán sus demás sesiones."
      >
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field label="Confirmar nueva contraseña" htmlFor="confirmPassword" error={state.errors?.confirmPassword?.[0]}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={pending}>
          Cambiar contraseña
        </Button>
      </div>
    </form>
  );
}
