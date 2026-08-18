"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { loginAction } from "@/server/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import type { ActionResult } from "@/lib/errors";

const initialState: ActionResult = { ok: false, message: "" };

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const navigated = useRef(false);

  useEffect(() => {
    if (state.ok && !navigated.current) {
      navigated.current = true;
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    }
  }, [state, router, next]);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {next && !state.ok && (
        <Alert kind="info">Debe iniciar sesión para continuar.</Alert>
      )}
      {!state.ok && state.message && (
        <Alert kind="error">{state.message}</Alert>
      )}

      <input type="hidden" name="next" value={next ?? ""} />

      <Field label="Correo electrónico" htmlFor="email" error={state.errors?.email?.[0]}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="correo@clinica.com"
          required
        />
      </Field>

      <Field label="Contraseña" htmlFor="password" error={state.errors?.password?.[0]}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
        />
      </Field>

      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="font-medium text-teal-700 hover:text-teal-800">
          ¿Olvidó su contraseña?
        </Link>
      </div>

      <Button type="submit" className="w-full" size="lg" loading={pending}>
        Ingresar
      </Button>
    </form>
  );
}
