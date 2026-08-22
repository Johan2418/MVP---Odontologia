"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { createPatientAction, updatePatientAction } from "@/server/actions/patient.actions";

interface PatientFormProps {
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    documentType: string | null;
    documentNumber: string | null;
    birthDate: Date | string | null;
    sex: string | null;
    phone: string | null;
    altPhone: string | null;
    email: string | null;
    address: string | null;
    city: string | null;
    occupation: string | null;
    maritalStatus: string | null;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    insurer: string | null;
    policyNumber: string | null;
    referralSource: string | null;
    generalObservations: string | null;
  };
  mode?: "create" | "edit";
}

export function PatientForm({ patient, mode = "create" }: PatientFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const formatDate = (d: Date | string | null | undefined): string => {
    if (!d) return "";
    const date = typeof d === "string" ? new Date(d) : d;
    return date.toISOString().split("T")[0];
  };

  const [form, setForm] = useState({
    firstName: patient?.firstName ?? "",
    lastName: patient?.lastName ?? "",
    documentType: patient?.documentType ?? "DNI",
    documentNumber: patient?.documentNumber ?? "",
    birthDate: formatDate(patient?.birthDate),
    sex: patient?.sex ?? "",
    phone: patient?.phone ?? "",
    altPhone: patient?.altPhone ?? "",
    email: patient?.email ?? "",
    address: patient?.address ?? "",
    city: patient?.city ?? "",
    occupation: patient?.occupation ?? "",
    maritalStatus: patient?.maritalStatus ?? "",
    emergencyContactName: patient?.emergencyContactName ?? "",
    emergencyContactPhone: patient?.emergencyContactPhone ?? "",
    insurer: patient?.insurer ?? "",
    policyNumber: patient?.policyNumber ?? "",
    referralSource: patient?.referralSource ?? "",
    generalObservations: patient?.generalObservations ?? "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: [] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    // Send raw data; zod schema handles coercion
    const data: Record<string, unknown> = {
      firstName: form.firstName,
      lastName: form.lastName,
    };
    if (form.documentType) data.documentType = form.documentType;
    if (form.documentNumber) data.documentNumber = form.documentNumber;
    if (form.birthDate) data.birthDate = form.birthDate;
    if (form.sex) data.sex = form.sex;
    if (form.phone) data.phone = form.phone;
    if (form.altPhone) data.altPhone = form.altPhone;
    if (form.email) data.email = form.email;
    if (form.address) data.address = form.address;
    if (form.city) data.city = form.city;
    if (form.occupation) data.occupation = form.occupation;
    if (form.maritalStatus) data.maritalStatus = form.maritalStatus;
    if (form.emergencyContactName) data.emergencyContactName = form.emergencyContactName;
    if (form.emergencyContactPhone) data.emergencyContactPhone = form.emergencyContactPhone;
    if (form.insurer) data.insurer = form.insurer;
    if (form.policyNumber) data.policyNumber = form.policyNumber;
    if (form.referralSource) data.referralSource = form.referralSource;
    if (form.generalObservations) data.generalObservations = form.generalObservations;

    try {
      const result = mode === "edit" && patient
        ? await updatePatientAction(patient.id, data)
        : await createPatientAction(data);

      if (result.ok) {
        const target = mode === "edit" && patient ? `/pacientes/${patient.id}` : "/pacientes";
        router.push(target);
        router.refresh();
      } else {
        setError(result.message);
        if (result.errors) {
          setFieldErrors(result.errors);
        }
      }
    } catch {
      setError("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  const getFieldError = (name: string) => fieldErrors[name]?.[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      {/* Datos personales */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Datos Personales</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Nombre *" error={getFieldError("firstName")}>
            <Input name="firstName" value={form.firstName} onChange={handleChange} required />
          </Field>
          <Field label="Apellido *" error={getFieldError("lastName")}>
            <Input name="lastName" value={form.lastName} onChange={handleChange} required />
          </Field>
          <Field label="Tipo de Documento">
            <select
              name="documentType"
              value={form.documentType ?? ""}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="DNI">DNI</option>
              <option value="CEDULA">Cédula</option>
              <option value="PASAPORTE">Pasaporte</option>
              <option value="RUC">RUC</option>
            </select>
          </Field>
          <Field label="Número de Documento" error={getFieldError("documentNumber")}>
            <Input name="documentNumber" value={form.documentNumber ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Fecha de Nacimiento" error={getFieldError("birthDate")}>
            <Input name="birthDate" type="date" value={form.birthDate} onChange={handleChange} />
          </Field>
          <Field label="Sexo">
            <select
              name="sex"
              value={form.sex ?? ""}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Seleccionar</option>
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
            </select>
          </Field>
        </div>
      </Card>

      {/* Contacto */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Contacto</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Teléfono" error={getFieldError("phone")}>
            <Input name="phone" value={form.phone ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Teléfono Alternativo" error={getFieldError("altPhone")}>
            <Input name="altPhone" value={form.altPhone ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Correo Electrónico" error={getFieldError("email")}>
            <Input name="email" type="email" value={form.email ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Dirección" error={getFieldError("address")}>
            <Input name="address" value={form.address ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Ciudad" error={getFieldError("city")}>
            <Input name="city" value={form.city ?? ""} onChange={handleChange} />
          </Field>
        </div>
      </Card>

      {/* Información adicional */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Información Adicional</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Ocupación" error={getFieldError("occupation")}>
            <Input name="occupation" value={form.occupation ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Estado Civil" error={getFieldError("maritalStatus")}>
            <Input name="maritalStatus" value={form.maritalStatus ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Contacto de Emergencia" error={getFieldError("emergencyContactName")}>
            <Input name="emergencyContactName" value={form.emergencyContactName ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Tel. Emergencia" error={getFieldError("emergencyContactPhone")}>
            <Input name="emergencyContactPhone" value={form.emergencyContactPhone ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Aseguradora" error={getFieldError("insurer")}>
            <Input name="insurer" value={form.insurer ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Nº Póliza" error={getFieldError("policyNumber")}>
            <Input name="policyNumber" value={form.policyNumber ?? ""} onChange={handleChange} />
          </Field>
          <Field label="Fuente de Referencia" error={getFieldError("referralSource")}>
            <Input name="referralSource" value={form.referralSource ?? ""} onChange={handleChange} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Observaciones Generales">
            <textarea
              name="generalObservations"
              value={form.generalObservations ?? ""}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="Notas generales sobre el paciente..."
            />
          </Field>
        </div>
      </Card>

      {/* Botones */}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={loading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Guardando..." : mode === "edit" ? "Guardar Cambios" : "Crear Paciente"}
        </Button>
      </div>
    </form>
  );
}
