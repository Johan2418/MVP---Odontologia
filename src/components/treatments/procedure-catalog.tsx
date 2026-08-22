"use client";

import { useState, useEffect, useMemo } from "react";
import { listProceduresAction, createProcedureAction, deactivateProcedureAction } from "@/server/actions/treatment.actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { formatMoney } from "@/lib/utils";

interface Procedure {
  id: string;
  code: string;
  name: string;
  category: string | null;
  price: number;
  estimatedDurationMinutes: number | null;
  description: string | null;
  active: boolean;
}

export function ProcedureCatalog() {
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", category: "", price: "", estimatedDurationMinutes: "", description: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await listProceduresAction();
      if (!cancelled) {
        if (result.ok && result.data) setProcedures(result.data as Procedure[]);
        else setError(result.message ?? "Error al cargar");
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (!search) return procedures;
    const s = search.toLowerCase();
    return procedures.filter((p) => p.name.toLowerCase().includes(s) || p.code.toLowerCase().includes(s) || (p.category ?? "").toLowerCase().includes(s));
  }, [procedures, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, Procedure[]>();
    for (const p of filtered) {
      const cat = p.category ?? "Sin categoría";
      const list = map.get(cat) ?? [];
      list.push(p);
      map.set(cat, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await createProcedureAction({
        code: form.code,
        name: form.name,
        category: form.category || undefined,
        price: Number(form.price) || 0,
        estimatedDurationMinutes: form.estimatedDurationMinutes ? Number(form.estimatedDurationMinutes) : undefined,
        description: form.description || undefined,
      });
      if (result.ok) {
        setShowForm(false);
        setForm({ code: "", name: "", category: "", price: "", estimatedDurationMinutes: "", description: "" });
        const reload = await listProceduresAction();
        if (reload.ok && reload.data) setProcedures(reload.data as Procedure[]);
      } else {
        setError(result.message);
      }
    } catch {
      setError("Error inesperado");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm("¿Desactivar este procedimiento?")) return;
    const result = await deactivateProcedureAction(id);
    if (result.ok) {
      const reload = await listProceduresAction();
      if (reload.ok && reload.data) setProcedures(reload.data as Procedure[]);
    } else {
      setError(result.message);
    }
  };

  if (loading) return <div className="p-6">Cargando catálogo...</div>;

  return (
    <div className="space-y-4">
      {error && <Alert kind="error">{error}</Alert>}

      <div className="flex gap-3 items-center">
        <Input type="text" placeholder="Buscar procedimiento..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-md" />
        <Button size="sm" onClick={() => setShowForm(!showForm)}>{showForm ? "Cancelar" : "+ Nuevo procedimiento"}</Button>
      </div>

      {showForm && (
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Nuevo Procedimiento</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Código *" error={undefined}><Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} required /></Field>
            <Field label="Nombre *" error={undefined}><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></Field>
            <Field label="Categoría" error={undefined}><Input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Ej: Endodoncia" /></Field>
            <Field label="Precio *" error={undefined}><Input type="number" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} required /></Field>
            <Field label="Duración (min)" error={undefined}><Input type="number" value={form.estimatedDurationMinutes} onChange={(e) => setForm((f) => ({ ...f, estimatedDurationMinutes: e.target.value }))} /></Field>
            <Field label="Descripción" error={undefined}><Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></Field>
            <div className="md:col-span-3 flex justify-end">
              <Button type="submit" loading={saving}>Crear</Button>
            </div>
          </form>
        </Card>
      )}

      {grouped.length === 0 ? (
        <p className="text-center py-12 text-slate-400">No hay procedimientos registrados</p>
      ) : (
        grouped.map(([cat, items]) => (
          <div key={cat}>
            <h3 className="text-sm font-semibold text-slate-500 uppercase mb-2">{cat}</h3>
            <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="text-left px-4 py-2 font-medium text-slate-600">Código</th>
                    <th className="text-left px-4 py-2 font-medium text-slate-600">Nombre</th>
                    <th className="text-right px-4 py-2 font-medium text-slate-600">Precio</th>
                    <th className="text-right px-4 py-2 font-medium text-slate-600">Duración</th>
                    <th className="px-4 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id} className="border-b border-slate-100">
                      <td className="px-4 py-2 font-mono text-slate-600">{p.code}</td>
                      <td className="px-4 py-2 font-medium text-slate-900">{p.name}</td>
                      <td className="px-4 py-2 text-right">{formatMoney(p.price)}</td>
                      <td className="px-4 py-2 text-right text-slate-500">{p.estimatedDurationMinutes ? `${p.estimatedDurationMinutes} min` : "—"}</td>
                      <td className="px-4 py-2">
                        <Button variant="ghost" size="sm" onClick={() => handleDeactivate(p.id)}>Desactivar</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
