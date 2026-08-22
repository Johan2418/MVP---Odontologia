"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { listTreatmentPlansAction } from "@/server/actions/treatment.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TreatmentPlan {
  id: string;
  name: string;
  date: string;
  status: string;
  patient: { id: string; firstName: string; lastName: string; historyNumber: string };
  professional: { firstName: string; lastName: string };
  _count: { items: number };
  items: Array<{ unitPrice: number; discount: number; subtotal: number }>;
}

const STATUS_CONFIG: Record<string, { label: string; tone: "blue" | "teal" | "green" | "amber" | "red" | "slate" | "purple" }> = {
  DRAFT: { label: "Borrador", tone: "slate" },
  PROPOSED: { label: "Propuesto", tone: "blue" },
  ACCEPTED: { label: "Aceptado", tone: "teal" },
  STARTED: { label: "Iniciado", tone: "purple" },
  PARTIALLY_COMPLETED: { label: "Parcial", tone: "amber" },
  COMPLETED: { label: "Completado", tone: "green" },
  REJECTED: { label: "Rechazado", tone: "red" },
  CANCELLED: { label: "Cancelado", tone: "slate" },
};

export function TreatmentPlansList() {
  const router = useRouter();
  const [plans, setPlans] = useState<TreatmentPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      const result = await listTreatmentPlansAction();
      if (result.ok && result.data) setPlans(result.data as TreatmentPlan[]);
      setLoading(false);
    })();
  }, []);

  const filtered = plans.filter((p) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return p.patient.firstName.toLowerCase().includes(s) || p.patient.lastName.toLowerCase().includes(s) || p.name.toLowerCase().includes(s);
  });

  if (loading) return <div className="p-6">Cargando planes...</div>;

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center">
        <Input type="text" placeholder="Buscar por paciente o nombre..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-md" />
        <Button size="sm" onClick={() => router.push("/tratamientos/nuevo")}>+ Nuevo plan</Button>
      </div>

      {filtered.length === 0 ? (
        <p className="text-center py-12 text-slate-400">No hay planes de tratamiento</p>
      ) : (
        <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-slate-600">Fecha</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Nombre</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Paciente</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Profesional</th>
                <th className="text-center px-4 py-3 font-medium text-slate-600">Ítems</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Total</th>
                <th className="text-center px-4 py-3 font-medium text-slate-600">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const total = p.items.reduce((sum, i) => sum + Number(i.subtotal), 0);
                const st = STATUS_CONFIG[p.status] ?? { label: p.status, tone: "slate" as const };
                return (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                    onClick={() => router.push(`/tratamientos/${p.id}`)}>
                    <td className="px-4 py-3 text-slate-600">{new Date(p.date).toLocaleDateString("es-ES")}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                    <td className="px-4 py-3">{p.patient.lastName}, {p.patient.firstName}</td>
                    <td className="px-4 py-3 text-slate-600">{p.professional.firstName} {p.professional.lastName}</td>
                    <td className="px-4 py-3 text-center"><Badge tone="blue">{p._count.items}</Badge></td>
                    <td className="px-4 py-3 text-right font-medium">${total.toLocaleString()}</td>
                    <td className="px-4 py-3 text-center"><Badge tone={st.tone}>{st.label}</Badge></td>
                    <td className="px-4 py-3"><Button variant="ghost" size="sm">Ver</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
