"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X } from "lucide-react";
import { createInformedConsentAction } from "@/server/actions/document.actions";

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

export function ConsentModal({
  patientId,
  patientName,
  professionals,
  onClose,
  onSuccess,
}: Props) {
  const [professionalId, setProfessionalId] = useState(professionals[0]?.id ?? "");
  const [procedureName, setProcedureName] = useState("");
  const [observations, setObservations] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!procedureName.trim()) {
      setError("Indica el procedimiento");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await createInformedConsentAction({
        patientId,
        professionalId,
        procedureName,
        observations,
      });

      if (!res.ok) {
        setError(res.message || "Error al registrar el consentimiento");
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
      <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Registrar Consentimiento Informado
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
          <Field label="Profesional responsable">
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

          <Field label="Procedimiento a Consentir">
            <Input
              placeholder="Ej. Extracción de Terceros Molares Quirúrgica"
              value={procedureName}
              onChange={(e) => setProcedureName(e.target.value)}
              required
            />
          </Field>

          <Field label="Observaciones / Riesgos explicados">
            <textarea
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Ej. Se explican riesgos de parestesia transitoria, inflamación y cuidados..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Crear Consentimiento
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
