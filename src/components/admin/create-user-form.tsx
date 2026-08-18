"use client";

import { useActionState } from "react";

import { createUserAction } from "@/server/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

const initialState = { ok: false, message: "" };

export function CreateUserForm({
  roles,
  professionals,
}: {
  roles: { id: string; code: string; name: string }[];
  professionals: { id: string; firstName: string; lastName: string }[];
}) {
  const [state, formAction, pending] = useActionState(createUserAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {!state.ok && state.message && <Alert kind="error">{state.message}</Alert>}
      {state.ok && state.message && (
        <Alert kind="success">
          {state.message}
          <p className="mt-2">
            <a href="/usuarios" className="font-semibold text-teal-700 underline">
              Volver al listado
            </a>
          </p>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombre completo" htmlFor="fullName" error={state.errors?.fullName?.[0]} className="sm:col-span-2">
          <Input id="fullName" name="fullName" placeholder="Nombre y apellidos" required />
        </Field>

        <Field label="Correo electrónico" htmlFor="email" error={state.errors?.email?.[0]}>
          <Input id="email" name="email" type="email" placeholder="correo@clinica.com" required />
        </Field>

        <Field label="Contraseña inicial" htmlFor="password" error={state.errors?.password?.[0]} hint="Mínimo 8 caracteres. El usuario podrá cambiarla después.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 block text-sm font-medium text-slate-700">Roles</legend>
        {state.errors?.roleIds && (
          <p role="alert" className="mb-1 text-xs font-medium text-red-600">
            {state.errors.roleIds[0]}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {roles.map((role) => (
            <label
              key={role.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 has-[:checked]:border-teal-500 has-[:checked]:bg-teal-50"
            >
              <input type="checkbox" name="roleIds" value={role.id} className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
              <Badge tone={role.code === "ADMIN" ? "purple" : "teal"}>{role.name}</Badge>
            </label>
          ))}
        </div>
      </fieldset>

      <Field
        label="Vincular a profesional"
        htmlFor="professionalId"
        hint="Opcional: asocia la cuenta al perfil de un odontólogo."
      >
        <Select id="professionalId" name="professionalId">
          <option value="">Sin vincular</option>
          {professionals.map((p) => (
            <option key={p.id} value={p.id}>
              {p.firstName} {p.lastName}
            </option>
          ))}
        </Select>
      </Field>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="active" defaultChecked className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
        Cuenta activa
      </label>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="submit" loading={pending}>
          Crear usuario
        </Button>
      </div>
    </form>
  );
}
