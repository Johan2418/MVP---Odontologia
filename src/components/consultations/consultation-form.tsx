"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { createConsultationAction, getConsultationFormDataAction } from "@/server/actions/consultation.actions";

interface FormData {
  professionals: Array<{ id: string; firstName: string; lastName: string }>;
  patients: Array<{ id: string; firstName: string; lastName: string; historyNumber: string }>;
  symptoms: Array<{ id: string; name: string }>;
  diagnoses: Array<{ id: string; name: string; code: string | null }>;
}

interface Props {
  defaultPatientId?: string;
  defaultProfessionalId?: string;
  defaultAppointmentId?: string;
}

export function ConsultationForm({ defaultPatientId, defaultProfessionalId, defaultAppointmentId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData | null>(null);
  const [formDataLoading, setFormDataLoading] = useState(true);

  const [form, setForm] = useState({
    patientId: defaultPatientId ?? "",
    professionalId: defaultProfessionalId ?? "",
    appointmentId: defaultAppointmentId ?? "",
    reason: "",
    date: new Date().toISOString().slice(0, 10),
  });

  // Symptoms
  const [symptoms, setSymptoms] = useState<Array<{
    symptomId: string;
    customName: string;
    intensity: string;
    duration: string;
    location: string;
    observations: string;
  }>>([]);

  // Pain assessment
  const [pain, setPain] = useState({
    scale: 0,
    zone: "",
    type: "",
    duration: "",
    triggers: "",
    observations: "",
  });
  const [hasPainAssessment, setHasPainAssessment] = useState(false);

  // Vital signs
  const [vitals, setVitals] = useState({
    bloodPressureSystolic: "",
    bloodPressureDiastolic: "",
    heartRate: "",
    temperature: "",
    weight: "",
    observations: "",
  });
  const [hasVitalSigns, setHasVitalSigns] = useState(false);

  // Diagnoses
  const [diagnoses, setDiagnoses] = useState<Array<{
    diagnosisId: string;
    customName: string;
    toothNumber: string;
    description: string;
    severity: string;
    observations: string;
  }>>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await getConsultationFormDataAction();
      if (!cancelled && result.ok && result.data) {
        setFormData(result.data as FormData);
      }
      if (!cancelled) setFormDataLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const addSymptom = () => {
    setSymptoms((prev) => [...prev, { symptomId: "", customName: "", intensity: "moderate", duration: "", location: "", observations: "" }]);
  };

  const updateSymptom = (i: number, field: string, value: string) => {
    setSymptoms((prev) => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  };

  const removeSymptom = (i: number) => {
    setSymptoms((prev) => prev.filter((_, idx) => idx !== i));
  };

  const addDiagnosis = () => {
    setDiagnoses((prev) => [...prev, { diagnosisId: "", customName: "", toothNumber: "", description: "", severity: "moderate", observations: "" }]);
  };

  const updateDiagnosis = (i: number, field: string, value: string) => {
    setDiagnoses((prev) => prev.map((d, idx) => idx === i ? { ...d, [field]: value } : d));
  };

  const removeDiagnosis = (i: number) => {
    setDiagnoses((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const input = {
      ...form,
      appointmentId: form.appointmentId || undefined,
      symptoms: symptoms.filter((s) => s.symptomId || s.customName).map((s) => ({
        symptomId: s.symptomId || undefined,
        customName: s.customName || undefined,
        intensity: s.intensity || undefined,
        duration: s.duration || undefined,
        location: s.location || undefined,
        observations: s.observations || undefined,
      })),
      painAssessment: hasPainAssessment ? {
        scale: pain.scale,
        zone: pain.zone || undefined,
        type: pain.type || undefined,
        duration: pain.duration || undefined,
        triggers: pain.triggers || undefined,
        observations: pain.observations || undefined,
      } : undefined,
      vitalSigns: hasVitalSigns ? {
        bloodPressureSystolic: vitals.bloodPressureSystolic ? Number(vitals.bloodPressureSystolic) : undefined,
        bloodPressureDiastolic: vitals.bloodPressureDiastolic ? Number(vitals.bloodPressureDiastolic) : undefined,
        heartRate: vitals.heartRate ? Number(vitals.heartRate) : undefined,
        temperature: vitals.temperature ? Number(vitals.temperature) : undefined,
        weight: vitals.weight ? Number(vitals.weight) : undefined,
        observations: vitals.observations || undefined,
      } : undefined,
      diagnoses: diagnoses.filter((d) => d.diagnosisId || d.customName).map((d) => ({
        diagnosisId: d.diagnosisId || undefined,
        customName: d.customName || undefined,
        toothNumber: d.toothNumber ? Number(d.toothNumber) : undefined,
        description: d.description || undefined,
        severity: d.severity || undefined,
        observations: d.observations || undefined,
      })),
    };

    try {
      const result = await createConsultationAction(input);
      if (result.ok) {
        router.push("/historial-clinico");
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  if (formDataLoading) {
    return <div className="p-6">Cargando formulario...</div>;
  }

  if (!formData) {
    return <Alert kind="error">No se pudieron cargar los datos del formulario</Alert>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      {/* Basic data */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Datos de la Consulta</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Paciente *" error={undefined}>
            <select name="patientId" value={form.patientId} onChange={handleChange} required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20">
              <option value="">Seleccionar paciente</option>
              {formData.patients.map((p) => (
                <option key={p.id} value={p.id}>{p.lastName}, {p.firstName} — {p.historyNumber}</option>
              ))}
            </select>
          </Field>
          <Field label="Profesional *" error={undefined}>
            <select name="professionalId" value={form.professionalId} onChange={handleChange} required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20">
              <option value="">Seleccionar profesional</option>
              {formData.professionals.map((p) => (
                <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
              ))}
            </select>
          </Field>
          <Field label="Fecha *" error={undefined}>
            <Input name="date" type="date" value={form.date} onChange={handleChange} required />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Motivo de consulta" error={undefined}>
            <textarea name="reason" value={form.reason} onChange={handleChange} rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              placeholder="Motivo de la consulta..." />
          </Field>
        </div>
      </Card>

      {/* Symptoms */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Síntomas</h3>
          <Button type="button" variant="secondary" size="sm" onClick={addSymptom}>+ Agregar síntoma</Button>
        </div>
        {symptoms.length === 0 && (
          <p className="text-sm text-slate-400">No se han registrado síntomas</p>
        )}
        <div className="space-y-3">
          {symptoms.map((s, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 bg-slate-50 rounded-lg">
              <select value={s.symptomId} onChange={(e) => updateSymptom(i, "symptomId", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">Síntoma del catálogo</option>
                {formData.symptoms.map((sym) => (
                  <option key={sym.id} value={sym.id}>{sym.name}</option>
                ))}
              </select>
              <input type="text" value={s.customName} onChange={(e) => updateSymptom(i, "customName", e.target.value)}
                placeholder="Síntoma personalizado" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
              <select value={s.intensity} onChange={(e) => updateSymptom(i, "intensity", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="leve">Leve</option>
                <option value="moderate">Moderado</option>
                <option value="intenso">Intenso</option>
              </select>
              <div className="flex gap-2">
                <input type="text" value={s.location} onChange={(e) => updateSymptom(i, "location", e.target.value)}
                  placeholder="Ubicación" className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <Button type="button" variant="ghost" size="sm" onClick={() => removeSymptom(i)}>✕</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Pain Assessment */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Evaluación del Dolor</h3>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={hasPainAssessment} onChange={(e) => setHasPainAssessment(e.target.checked)} className="rounded" />
            Registrar dolor
          </label>
        </div>
        {hasPainAssessment && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Escala (0-10)" error={undefined}>
              <Input type="number" min={0} max={10} value={pain.scale} onChange={(e) => setPain((p) => ({ ...p, scale: Number(e.target.value) }))} />
            </Field>
            <Field label="Zona" error={undefined}>
              <input type="text" value={pain.zone} onChange={(e) => setPain((p) => ({ ...p, zone: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" placeholder="Ej: cuadrante superior derecho" />
            </Field>
            <Field label="Tipo" error={undefined}>
              <input type="text" value={pain.type} onChange={(e) => setPain((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" placeholder="Ej: pulsátil, punzante" />
            </Field>
          </div>
        )}
      </Card>

      {/* Vital Signs */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Signos Vitales</h3>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={hasVitalSigns} onChange={(e) => setHasVitalSigns(e.target.checked)} className="rounded" />
            Registrar signos
          </label>
        </div>
        {hasVitalSigns && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Field label="PA Sistólica" error={undefined}>
              <Input type="number" value={vitals.bloodPressureSystolic} onChange={(e) => setVitals((v) => ({ ...v, bloodPressureSystolic: e.target.value }))} placeholder="mmHg" />
            </Field>
            <Field label="PA Diastólica" error={undefined}>
              <Input type="number" value={vitals.bloodPressureDiastolic} onChange={(e) => setVitals((v) => ({ ...v, bloodPressureDiastolic: e.target.value }))} placeholder="mmHg" />
            </Field>
            <Field label="FC" error={undefined}>
              <Input type="number" value={vitals.heartRate} onChange={(e) => setVitals((v) => ({ ...v, heartRate: e.target.value }))} placeholder="lpm" />
            </Field>
            <Field label="Temp" error={undefined}>
              <Input type="number" step="0.1" value={vitals.temperature} onChange={(e) => setVitals((v) => ({ ...v, temperature: e.target.value }))} placeholder="°C" />
            </Field>
            <Field label="Peso" error={undefined}>
              <Input type="number" step="0.1" value={vitals.weight} onChange={(e) => setVitals((v) => ({ ...v, weight: e.target.value }))} placeholder="kg" />
            </Field>
          </div>
        )}
      </Card>

      {/* Diagnoses */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Diagnósticos</h3>
          <Button type="button" variant="secondary" size="sm" onClick={addDiagnosis}>+ Agregar diagnóstico</Button>
        </div>
        {diagnoses.length === 0 && (
          <p className="text-sm text-slate-400">No se han registrado diagnósticos</p>
        )}
        <div className="space-y-3">
          {diagnoses.map((d, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-3 bg-slate-50 rounded-lg">
              <select value={d.diagnosisId} onChange={(e) => updateDiagnosis(i, "diagnosisId", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">Diagnóstico del catálogo</option>
                {formData.diagnoses.map((diag) => (
                  <option key={diag.id} value={diag.id}>{diag.code ? `${diag.code} — ` : ""}{diag.name}</option>
                ))}
              </select>
              <input type="text" value={d.customName} onChange={(e) => updateDiagnosis(i, "customName", e.target.value)}
                placeholder="Diagnóstico personalizado" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
              <input type="number" value={d.toothNumber} onChange={(e) => updateDiagnosis(i, "toothNumber", e.target.value)}
                placeholder="Pieza" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
              <select value={d.severity} onChange={(e) => updateDiagnosis(i, "severity", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="leve">Leve</option>
                <option value="moderate">Moderado</option>
                <option value="severe">Severo</option>
              </select>
              <div className="flex gap-2">
                <input type="text" value={d.observations} onChange={(e) => updateDiagnosis(i, "observations", e.target.value)}
                  placeholder="Obs." className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <Button type="button" variant="ghost" size="sm" onClick={() => removeDiagnosis(i)}>✕</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Submit */}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={loading}>Cancelar</Button>
        <Button type="submit" disabled={loading}>{loading ? "Guardando..." : "Registrar Consulta"}</Button>
      </div>
    </form>
  );
}
