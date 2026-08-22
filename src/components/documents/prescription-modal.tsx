"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Plus, Trash2, X } from "lucide-react";
import { createPrescriptionAction } from "@/server/actions/document.actions";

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

interface ItemRow {
  medicationName: string;
  presentation: string;
  concentration: string;
  dose: string;
  frequency: string;
  duration: string;
  route: string;
  instructions: string;
}

const emptyItem: ItemRow = {
  medicationName: "",
  presentation: "Comprimidos",
  concentration: "",
  dose: "1",
  frequency: "Cada 8 horas",
  duration: "5 días",
  route: "Oral",
  instructions: "Tomar después de los alimentos",
};

export function PrescriptionModal({
  patientId,
  patientName,
  professionals,
  onClose,
  onSuccess,
}: Props) {
  const [professionalId, setProfessionalId] = useState(professionals[0]?.id ?? "");
  const [recommendations, setRecommendations] = useState("");
  const [warnings, setWarnings] = useState("");
  const [items, setItems] = useState<ItemRow[]>([{ ...emptyItem }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addItem = () => {
    setItems([...items, { ...emptyItem }]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof ItemRow, value: string) => {
    const next = [...items];
    next[index] = { ...next[index]!, [field]: value };
    setItems(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!professionalId) {
      setError("Selecciona el odontólogo prescriptor");
      return;
    }
    const hasEmptyMed = items.some((it) => !it.medicationName.trim());
    if (hasEmptyMed) {
      setError("Todos los medicamentos deben tener un nombre");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await createPrescriptionAction({
        patientId,
        professionalId,
        recommendations,
        warnings,
        items,
      });

      if (!res.ok) {
        setError(res.message || "Error al crear la receta");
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
      <div className="relative w-full max-w-3xl rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Emitir Receta Médica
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
          <Field label="Profesional prescriptor">
            <select
              value={professionalId}
              onChange={(e) => setProfessionalId(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              required
            >
              <option value="">Seleccione...</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  Dr(a). {p.firstName} {p.lastName}
                </option>
              ))}
            </select>
          </Field>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Medicamentos indicados
              </label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="h-4 w-4 mr-1" />
                Agregar medicamento
              </Button>
            </div>

            {items.map((it, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 space-y-3 relative"
              >
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="absolute top-3 right-3 text-red-500 hover:text-red-700 p-1"
                    title="Eliminar medicamento"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Field label="Medicamento (Genérico / Comercial)">
                    <Input
                      placeholder="Ej. Amoxicilina + Ácido Clavulánico"
                      value={it.medicationName}
                      onChange={(e) => updateItem(idx, "medicationName", e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Concentración">
                    <Input
                      placeholder="Ej. 875mg / 125mg"
                      value={it.concentration}
                      onChange={(e) => updateItem(idx, "concentration", e.target.value)}
                    />
                  </Field>
                  <Field label="Presentación">
                    <Input
                      placeholder="Ej. Comprimidos, Jarabe"
                      value={it.presentation}
                      onChange={(e) => updateItem(idx, "presentation", e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Field label="Dosis">
                    <Input
                      placeholder="Ej. 1 tableta"
                      value={it.dose}
                      onChange={(e) => updateItem(idx, "dose", e.target.value)}
                    />
                  </Field>
                  <Field label="Frecuencia">
                    <Input
                      placeholder="Ej. Cada 8 horas"
                      value={it.frequency}
                      onChange={(e) => updateItem(idx, "frequency", e.target.value)}
                    />
                  </Field>
                  <Field label="Duración">
                    <Input
                      placeholder="Ej. 7 días"
                      value={it.duration}
                      onChange={(e) => updateItem(idx, "duration", e.target.value)}
                    />
                  </Field>
                  <Field label="Vía">
                    <Input
                      placeholder="Ej. Oral"
                      value={it.route}
                      onChange={(e) => updateItem(idx, "route", e.target.value)}
                    />
                  </Field>
                </div>

                <Field label="Instrucciones específicas">
                  <Input
                    placeholder="Ej. Tomar 30 min antes de la comida con abundante agua"
                    value={it.instructions}
                    onChange={(e) => updateItem(idx, "instructions", e.target.value)}
                  />
                </Field>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Recomendaciones generales">
              <textarea
                rows={2}
                value={recommendations}
                onChange={(e) => setRecommendations(e.target.value)}
                placeholder="Ej. Mantener reposo relativo, no realizar esfuerzos físicos..."
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </Field>

            <Field label="Advertencias / Signos de alarma">
              <textarea
                rows={2}
                value={warnings}
                onChange={(e) => setWarnings(e.target.value)}
                placeholder="Ej. En caso de reacción alérgica suspender y consultar de inmediato..."
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </Field>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Guardar Receta
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
