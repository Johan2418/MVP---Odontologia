"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface ConsultationData {
  id: string;
  reason: string | null;
  date: string;
  patient: { id: string; firstName: string; lastName: string; historyNumber: string };
  professional: { id: string; firstName: string; lastName: string };
  symptoms: Array<{
    id: string;
    customName: string | null;
    intensity: string | null;
    duration: string | null;
    location: string | null;
    observations: string | null;
    symptom: { name: string } | null;
  }>;
  painAssessment: {
    scale: number;
    zone: string | null;
    type: string | null;
    duration: string | null;
    triggers: string | null;
    observations: string | null;
  } | null;
  vitalSigns: {
    bloodPressureSystolic: number | null;
    bloodPressureDiastolic: number | null;
    heartRate: number | null;
    temperature: number | string | null;
    weight: number | string | null;
    observations: string | null;
  } | null;
  diagnoses: Array<{
    id: string;
    customName: string | null;
    toothNumber: number | null;
    description: string | null;
    severity: string | null;
    observations: string | null;
    diagnosis: { name: string; code: string | null } | null;
  }>;
}

export function ConsultationDetail({ consultation }: { consultation: ConsultationData }) {
  const date = new Date(consultation.date);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Consulta del {date.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2>
            <p className="text-sm text-slate-500 mt-1">
              Paciente: {consultation.patient.lastName}, {consultation.patient.firstName} — Historia: {consultation.patient.historyNumber}
            </p>
            <p className="text-sm text-slate-500">
              Profesional: {consultation.professional.firstName} {consultation.professional.lastName}
            </p>
          </div>
        </div>
        {consultation.reason && (
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500 uppercase">Motivo de consulta</p>
            <p className="text-sm text-slate-700 mt-1">{consultation.reason}</p>
          </div>
        )}
      </Card>

      {/* Symptoms */}
      {consultation.symptoms.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Síntomas</h3>
          <div className="space-y-2">
            {consultation.symptoms.map((s) => (
              <div key={s.id} className="flex items-center gap-3 text-sm p-2 bg-slate-50 rounded">
                <span className="font-medium text-slate-900">{s.symptom?.name ?? s.customName}</span>
                {s.intensity && <Badge tone={s.intensity === "intenso" ? "red" : s.intensity === "moderate" ? "amber" : "teal"}>{s.intensity}</Badge>}
                {s.location && <span className="text-slate-500">— {s.location}</span>}
                {s.duration && <span className="text-slate-400">({s.duration})</span>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Pain Assessment */}
      {consultation.painAssessment && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Evaluación del Dolor</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Escala</p>
              <p className="font-semibold text-lg">{consultation.painAssessment.scale}/10</p>
            </div>
            {consultation.painAssessment.zone && (
              <div><p className="text-xs text-slate-500">Zona</p><p className="font-medium">{consultation.painAssessment.zone}</p></div>
            )}
            {consultation.painAssessment.type && (
              <div><p className="text-xs text-slate-500">Tipo</p><p className="font-medium">{consultation.painAssessment.type}</p></div>
            )}
            {consultation.painAssessment.triggers && (
              <div><p className="text-xs text-slate-500">Desencadenantes</p><p className="font-medium">{consultation.painAssessment.triggers}</p></div>
            )}
          </div>
        </Card>
      )}

      {/* Vital Signs */}
      {consultation.vitalSigns && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Signos Vitales</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
            {consultation.vitalSigns.bloodPressureSystolic && (
              <div>
                <p className="text-xs text-slate-500">Presión arterial</p>
                <p className="font-semibold">{consultation.vitalSigns.bloodPressureSystolic}/{consultation.vitalSigns.bloodPressureDiastolic} mmHg</p>
              </div>
            )}
            {consultation.vitalSigns.heartRate && (
              <div><p className="text-xs text-slate-500">FC</p><p className="font-semibold">{consultation.vitalSigns.heartRate} lpm</p></div>
            )}
            {consultation.vitalSigns.temperature && (
              <div><p className="text-xs text-slate-500">Temperatura</p><p className="font-semibold">{consultation.vitalSigns.temperature}°C</p></div>
            )}
            {consultation.vitalSigns.weight && (
              <div><p className="text-xs text-slate-500">Peso</p><p className="font-semibold">{consultation.vitalSigns.weight} kg</p></div>
            )}
          </div>
        </Card>
      )}

      {/* Diagnoses */}
      {consultation.diagnoses.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Diagnósticos</h3>
          <div className="space-y-2">
            {consultation.diagnoses.map((d) => (
              <div key={d.id} className="flex items-center gap-3 text-sm p-2 bg-slate-50 rounded">
                <span className="font-medium text-slate-900">
                  {d.diagnosis?.code ? `${d.diagnosis.code} — ` : ""}{d.diagnosis?.name ?? d.customName}
                </span>
                {d.toothNumber && <Badge tone="blue">Pieza {d.toothNumber}</Badge>}
                {d.severity && <Badge tone={d.severity === "severe" ? "red" : d.severity === "moderate" ? "amber" : "teal"}>{d.severity}</Badge>}
                {d.observations && <span className="text-slate-400">— {d.observations}</span>}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
