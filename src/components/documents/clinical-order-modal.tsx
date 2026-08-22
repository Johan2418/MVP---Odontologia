"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X } from "lucide-react";
import { createClinicalOrderAction } from "@/server/actions/document.actions";

interface Professional {
  id: string;
  firstName: string;
  lastName: string;
}

interface Props {
  patientId: string;
  patientName: string;
  professionals: Professional[];
  onClose: () => void;
  onSuccess: () => void;
}

export function ClinicalOrderModal({
  patientId,
  patientName,
  professionals,
  onClose,
  onSuccess,
}: Props) {
  const [professionalId, setProfessionalId] = useState(professionals[0]?.id ?? "");
  const [type, setType] = useState<
    "XRAY" | "SPECIALIST_REFERRAL" | "POSTOP_INSTRUCTIONS" | "EXAM_REQUEST" | "ATTENTION_CERTIFICATE" | "OTHER"
  >("XRAY");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Indica el título de la orden");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await createClinicalOrderAction({
        patientId,
        professionalId,
        type,
        title,
        content,
        notes,
      });

      if (!res.ok) {
        setError(res.message || "Error al crear la orden");
        return;
      }
      onSuccess();
    } catch {
      setError("Error inesperado al guardar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Emitir Orden o Constancia Clínica
            </h2>
            <p className="text-sm text-zinc-500">Paciente: {patientName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4">
            <Alert kind="error">{error}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Tipo de Orden">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="XRAY">Orden Radiográfica</option>
                <option value="SPECIALIST_REFERRAL">Interconsulta / Referencia</option>
                <option value="POSTOP_INSTRUCTIONS">Indicaciones Postoperatorias</option>
                <option value="EXAM_REQUEST">Exámenes de Laboratorio</option>
                <option value="ATTENTION_CERTIFICATE">Certificado de Atención</option>
                <option value="OTHER">Otro Documento</option>
              </select>
            </Field>

            <Field label="Profesional Emisor">
              <select
                value={professionalId}
                onChange={(e) => setProfessionalId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                required
              >
                {professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    Dr(a). {p.firstName} {p.lastName}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Título de la Orden">
            <Input
              placeholder="Ej. Radiografía Panorámica y Periapical Pieza 38"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </Field>

          <Field label="Detalle / Justificación / Indicaciones">
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describa el motivo del examen, instrucciones para el centro radiológico o el paciente..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </Field>

          <Field label="Observaciones internas (opcional)">
            <Input
              placeholder="Notas para el equipo clínico..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Guardar Orden
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
