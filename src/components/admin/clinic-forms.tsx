"use client";

import { useActionState } from "react";

import { updateClinicAction, updateScheduleAction } from "@/server/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState = { ok: false, message: "" };

const DAYS = [
  { value: 1, label: "Lunes" },
  { value: 2, label: "Martes" },
  { value: 3, label: "Miércoles" },
  { value: 4, label: "Jueves" },
  { value: 5, label: "Viernes" },
  { value: 6, label: "Sábado" },
  { value: 0, label: "Domingo" },
];

export function ClinicInfoForm({
  clinic,
}: {
  clinic: {
    name: string;
    legalName: string | null;
    taxId: string | null;
    address: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    website: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState(updateClinicAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {!state.ok && state.message && <Alert kind="error">{state.message}</Alert>}
      {state.ok && state.message && <Alert kind="success">{state.message}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombre de la clínica" htmlFor="name" error={state.errors?.name?.[0]} className="sm:col-span-2">
          <Input id="name" name="name" defaultValue={clinic.name} required />
        </Field>
        <Field label="Razón social" htmlFor="legalName">
          <Input id="legalName" name="legalName" defaultValue={clinic.legalName ?? ""} />
        </Field>
        <Field label="Identificación fiscal (RUC/CIF)" htmlFor="taxId">
          <Input id="taxId" name="taxId" defaultValue={clinic.taxId ?? ""} />
        </Field>
        <Field label="Dirección" htmlFor="address" className="sm:col-span-2">
          <Input id="address" name="address" defaultValue={clinic.address ?? ""} />
        </Field>
        <Field label="Teléfono" htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={clinic.phone ?? ""} />
        </Field>
        <Field label="WhatsApp" htmlFor="whatsapp">
          <Input id="whatsapp" name="whatsapp" defaultValue={clinic.whatsapp ?? ""} />
        </Field>
        <Field label="Correo" htmlFor="email" error={state.errors?.email?.[0]}>
          <Input id="email" name="email" type="email" defaultValue={clinic.email ?? ""} />
        </Field>
        <Field label="Sitio web" htmlFor="website">
          <Input id="website" name="website" defaultValue={clinic.website ?? ""} />
        </Field>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-4">
        <Button type="submit" loading={pending}>
          Guardar información
        </Button>
      </div>
    </form>
  );
}

export function ScheduleForm({
  workDays,
  openTime,
  closeTime,
}: {
  workDays: number[];
  openTime: string;
  closeTime: string;
}) {
  const [state, formAction, pending] = useActionState(updateScheduleAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {!state.ok && state.message && <Alert kind="error">{state.message}</Alert>}
      {state.ok && state.message && <Alert kind="success">{state.message}</Alert>}

      <fieldset>
        <legend className="mb-2 block text-sm font-medium text-slate-700">Días laborables</legend>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day) => (
            <label
              key={day.value}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 has-[:checked]:border-teal-500 has-[:checked]:bg-teal-50"
            >
              <input
                type="checkbox"
                name="workDays"
                value={day.value}
                defaultChecked={workDays.includes(day.value)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              {day.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Hora de apertura" htmlFor="openTime" error={state.errors?.openTime?.[0]}>
          <Input id="openTime" name="openTime" type="time" defaultValue={openTime} required />
        </Field>
        <Field label="Hora de cierre" htmlFor="closeTime" error={state.errors?.closeTime?.[0]}>
          <Input id="closeTime" name="closeTime" type="time" defaultValue={closeTime} required />
        </Field>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-4">
        <Button type="submit" loading={pending}>
          Guardar horario
        </Button>
      </div>
    </form>
  );
}
