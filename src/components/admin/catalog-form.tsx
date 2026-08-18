"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";

import {
  createCatalogItemAction,
  toggleCatalogItemAction,
} from "@/server/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState = { ok: false, message: "" };

export interface CatalogFormOptions {
  hasCode?: boolean;
  hasColor?: boolean;
  hasPrice?: boolean;
  hasDuration?: boolean;
  hasCategory?: boolean;
}

export function CatalogForm({
  catalogKey,
  options,
}: {
  catalogKey: string;
  options: CatalogFormOptions;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    createCatalogItemAction.bind(null, catalogKey),
    initialState,
  );

  return (
    <form
      action={async (formData) => {
        const result = (await formAction(formData)) as unknown as { ok: boolean };
        if (result.ok) router.refresh();
      }}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {!state.ok && state.message && (
        <div className="sm:col-span-2 lg:col-span-3">
          <Alert kind="error">{state.message}</Alert>
        </div>
      )}

      <Field label="Nombre" htmlFor="name" error={state.errors?.name?.[0]}>
        <Input id="name" name="name" placeholder="Nombre del elemento" required />
      </Field>

      {options.hasCode && (
        <Field label="Código" htmlFor="code" error={state.errors?.code?.[0]} hint="Opcional: se genera automáticamente">
          <Input id="code" name="code" placeholder="Ej. PROC-01" />
        </Field>
      )}

      {options.hasColor && (
        <Field label="Color" htmlFor="color">
          <div className="flex items-center gap-2">
            <Input id="color" name="color" type="color" className="h-9 w-14 p-1" defaultValue="#94a3b8" />
            <span className="text-xs text-slate-500">Representación visual</span>
          </div>
        </Field>
      )}

      {options.hasDuration && (
        <Field label="Duración (min)" htmlFor="durationMinutes">
          <Input id="durationMinutes" name="durationMinutes" type="number" min={0} defaultValue={30} />
        </Field>
      )}

      {options.hasPrice && (
        <Field label="Precio" htmlFor="price">
          <Input id="price" name="price" type="number" min={0} step="0.01" defaultValue={0} />
        </Field>
      )}

      {options.hasCategory && (
        <Field label="Categoría" htmlFor="category">
          <Input id="category" name="category" placeholder="Ej. Restauradora" />
        </Field>
      )}

      <Field label="Descripción" htmlFor="description" className="sm:col-span-2 lg:col-span-2">
        <Input id="description" name="description" placeholder="Opcional" />
      </Field>

      <div className="flex items-end">
        <Button type="submit" loading={pending} className="w-full">
          Agregar
        </Button>
      </div>
    </form>
  );
}

export function CatalogToggle({ id, active, catalogKey }: { id: string; active: boolean; catalogKey: string }) {
  const router = useRouter();

  return (
    <form
      action={async () => {
        const formData = new FormData();
        formData.set("key", catalogKey);
        formData.set("id", id);
        formData.set("active", String(!active));
        await toggleCatalogItemAction(formData);
        router.refresh();
      }}
    >
      <Button type="submit" variant={active ? "secondary" : "outline"} size="sm">
        {active ? "Activo" : "Inactivo"}
      </Button>
    </form>
  );
}
