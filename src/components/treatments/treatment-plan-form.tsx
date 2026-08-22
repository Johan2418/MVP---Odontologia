"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { createTreatmentPlanAction } from "@/server/actions/treatment.actions";
import { listProceduresAction } from "@/server/actions/treatment.actions";
import { getConsultationFormDataAction } from "@/server/actions/consultation.actions";
import { formatMoney } from "@/lib/utils";

interface Procedure {
  id: string;
  code: string;
  name: string;
  price: number;
  estimatedDurationMinutes: number | null;
}

interface FormData {
  professionals: Array<{ id: string; firstName: string; lastName: string }>;
  patients: Array<{ id: string; firstName: string; lastName: string; historyNumber: string }>;
}

interface PlanItem {
  procedureCatalogId: string;
  customName: string;
  toothNumber: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  notes: string;
}

export function TreatmentPlanForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData | null>(null);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [formDataLoading, setFormDataLoading] = useState(true);

  const [form, setForm] = useState({ patientId: "", professionalId: "", name: "", observations: "" });
  const [items, setItems] = useState<PlanItem[]>([{ procedureCatalogId: "", customName: "", toothNumber: "", quantity: "1", unitPrice: "0", discount: "0", notes: "" }]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [fdResult, procResult] = await Promise.all([
        getConsultationFormDataAction(),
        listProceduresAction(),
      ]);
      if (!cancelled) {
        if (fdResult.ok && fdResult.data) setFormData(fdResult.data as FormData);
        if (procResult.ok && procResult.data) setProcedures(procResult.data as Procedure[]);
        setFormDataLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const addItem = () => {
    setItems((prev) => [...prev, { procedureCatalogId: "", customName: "", toothNumber: "", quantity: "1", unitPrice: "0", discount: "0", notes: "" }]);
  };

  const updateItem = (i: number, field: keyof PlanItem, value: string) => {
    setItems((prev) => prev.map((item, idx) => {
      if (idx !== i) return item;
      const next = { ...item, [field]: value };
      // Auto-fill price and name from procedure catalog
      if (field === "procedureCatalogId" && value) {
        const proc = procedures.find((p) => p.id === value);
        if (proc) {
          next.customName = proc.name;
          next.unitPrice = String(proc.price);
        }
      }
      return next;
    }));
  };

  const removeItem = (i: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  };

  const total = items.reduce((sum, i) => sum + (Number(i.unitPrice) * Number(i.quantity)) - Number(i.discount), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const validItems = items.filter((i) => i.procedureCatalogId || i.customName).map((i) => ({
      procedureCatalogId: i.procedureCatalogId || undefined,
      customName: i.customName || undefined,
      toothNumber: i.toothNumber ? Number(i.toothNumber) : undefined,
      quantity: Number(i.quantity) || 1,
      unitPrice: Number(i.unitPrice) || 0,
      discount: Number(i.discount) || 0,
      notes: i.notes || undefined,
    }));

    try {
      const result = await createTreatmentPlanAction({ ...form, items: validItems });
      if (result.ok) {
        router.push("/tratamientos");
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

  if (formDataLoading) return <div className="p-6">Cargando...</div>;
  if (!formData) return <Alert kind="error">Error al cargar datos</Alert>;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Datos del Plan</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Nombre *" error={undefined}>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required placeholder="Ej: Rehabilitación parcial" />
          </Field>
          <Field label="Paciente *" error={undefined}>
            <select value={form.patientId} onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))} required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">Seleccionar paciente</option>
              {formData.patients.map((p) => <option key={p.id} value={p.id}>{p.lastName}, {p.firstName} — {p.historyNumber}</option>)}
            </select>
          </Field>
          <Field label="Profesional *" error={undefined}>
            <select value={form.professionalId} onChange={(e) => setForm((f) => ({ ...f, professionalId: e.target.value }))} required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">Seleccionar profesional</option>
              {formData.professionals.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
            </select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Observaciones" error={undefined}>
            <textarea value={form.observations} onChange={(e) => setForm((f) => ({ ...f, observations: e.target.value }))} rows={2}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" placeholder="Observaciones..." />
          </Field>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Procedimientos</h3>
          <Button type="button" variant="secondary" size="sm" onClick={addItem}>+ Agregar</Button>
        </div>

        <div className="space-y-3">
          {items.map((item, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-7 gap-2 p-3 bg-slate-50 rounded-lg items-end">
              <div className="md:col-span-2">
                <label className="text-xs text-slate-500">Procedimiento</label>
                <select value={item.procedureCatalogId} onChange={(e) => updateItem(i, "procedureCatalogId", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm mt-1">
                  <option value="">Personalizado</option>
                  {procedures.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500">Nombre</label>
                <Input value={item.customName} onChange={(e) => updateItem(i, "customName", e.target.value)} placeholder="Nombre" className="mt-1" />
              </div>
              <div>
                <label className="text-xs text-slate-500">Pieza</label>
                <Input type="number" value={item.toothNumber} onChange={(e) => updateItem(i, "toothNumber", e.target.value)} placeholder="#" className="mt-1" />
              </div>
              <div>
                <label className="text-xs text-slate-500">Precio</label>
                <Input type="number" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(i, "unitPrice", e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-xs text-slate-500">Cant.</label>
                <Input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} className="mt-1" />
              </div>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(i)} disabled={items.length <= 1}>✕</Button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-right text-lg font-bold text-slate-900">
          Total: {formatMoney(total)}
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={loading}>Cancelar</Button>
        <Button type="submit" disabled={loading}>{loading ? "Guardando..." : "Crear Plan"}</Button>
      </div>
    </form>
  );
}
