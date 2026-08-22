"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { updateTreatmentPlanStatusAction, updateTreatmentItemStatusAction } from "@/server/actions/treatment.actions";
import { formatMoney } from "@/lib/utils";

interface TreatmentItem {
  id: string;
  customName: string | null;
  toothNumber: number | null;
  surface: string | null;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
  status: string;
  notes: string | null;
  estimatedDurationMinutes: number | null;
  procedure: { code: string; name: string } | null;
  professional: { firstName: string; lastName: string } | null;
}

interface PlanData {
  id: string;
  name: string;
  date: string;
  status: string;
  observations: string | null;
  patient: { id: string; firstName: string; lastName: string; historyNumber: string };
  professional: { firstName: string; lastName: string };
  diagnosis: { customName: string | null; diagnosis: { name: string } | null } | null;
  items: TreatmentItem[];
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

const ITEM_STATUS: Record<string, { label: string; tone: "blue" | "teal" | "green" | "amber" | "slate" }> = {
  RECOMMENDED: { label: "Recomendado", tone: "blue" },
  BUDGETED: { label: "Presupuestado", tone: "slate" },
  APPROVED: { label: "Aprobado", tone: "teal" },
  SCHEDULED: { label: "Programado", tone: "amber" },
  STARTED: { label: "Iniciado", tone: "purple" as never },
  COMPLETED: { label: "Completado", tone: "green" },
  CANCELLED: { label: "Cancelado", tone: "slate" },
};

const PLAN_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["PROPOSED", "CANCELLED"],
  PROPOSED: ["ACCEPTED", "REJECTED", "CANCELLED"],
  ACCEPTED: ["STARTED", "CANCELLED"],
  STARTED: ["PARTIALLY_COMPLETED", "COMPLETED"],
  PARTIALLY_COMPLETED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function TreatmentPlanDetail({ plan }: { plan: PlanData }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const st = STATUS_CONFIG[plan.status] ?? { label: plan.status, tone: "slate" as const };
  const transitions = PLAN_TRANSITIONS[plan.status] ?? [];
  const total = plan.items.reduce((sum, i) => sum + Number(i.subtotal), 0);
  const completedTotal = plan.items.filter((i) => i.status === "COMPLETED").reduce((sum, i) => sum + Number(i.subtotal), 0);

  const handleStatusChange = async (status: string) => {
    setLoading(true);
    setError(null);
    const result = await updateTreatmentPlanStatusAction(plan.id, status);
    if (result.ok) router.refresh();
    else setError(result.message);
    setLoading(false);
  };

  const handleItemStatus = async (itemId: string, status: string) => {
    setLoading(true);
    const result = await updateTreatmentItemStatusAction(itemId, status);
    if (result.ok) router.refresh();
    else setError(result.message);
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      {/* Header */}
      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
            <p className="text-sm text-slate-500 mt-1">
              {plan.patient.lastName}, {plan.patient.firstName} — Historia: {plan.patient.historyNumber}
            </p>
            <p className="text-sm text-slate-500">
              Profesional: {plan.professional.firstName} {plan.professional.lastName} | Fecha: {new Date(plan.date).toLocaleDateString("es-ES")}
            </p>
          </div>
          <Badge tone={st.tone}>{st.label}</Badge>
        </div>

        {plan.diagnosis && (
          <div className="mt-4">
            <p className="text-xs text-slate-500 uppercase">Diagnóstico</p>
            <p className="text-sm font-medium">{plan.diagnosis.diagnosis?.name ?? plan.diagnosis.customName}</p>
          </div>
        )}
        {plan.observations && (
          <div className="mt-3">
            <p className="text-xs text-slate-500 uppercase">Observaciones</p>
            <p className="text-sm">{plan.observations}</p>
          </div>
        )}

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Progreso</span>
            <span>{completedTotal.toLocaleString()} / {total.toLocaleString()}</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div className="bg-teal-500 h-2 rounded-full transition-all" style={{ width: `${total > 0 ? (completedTotal / total) * 100 : 0}%` }} />
          </div>
        </div>
      </Card>

      {/* Items */}
      <Card className="p-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Procedimientos ({plan.items.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left px-3 py-2 font-medium text-slate-600">#</th>
                <th className="text-left px-3 py-2 font-medium text-slate-600">Procedimiento</th>
                <th className="text-center px-3 py-2 font-medium text-slate-600">Pieza</th>
                <th className="text-right px-3 py-2 font-medium text-slate-600">Cant.</th>
                <th className="text-right px-3 py-2 font-medium text-slate-600">Precio</th>
                <th className="text-right px-3 py-2 font-medium text-slate-600">Subtotal</th>
                <th className="text-center px-3 py-2 font-medium text-slate-600">Estado</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {plan.items.map((item, i) => {
                const ist = ITEM_STATUS[item.status] ?? { label: item.status, tone: "slate" as const };
                return (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                    <td className="px-3 py-2">
                      <span className="font-medium">{item.procedure?.name ?? item.customName}</span>
                      {item.toothNumber && <span className="text-slate-400 ml-2">Pieza {item.toothNumber}</span>}
                      {item.notes && <p className="text-xs text-slate-400 mt-0.5">{item.notes}</p>}
                    </td>
                    <td className="px-3 py-2 text-center">{item.toothNumber ?? "—"}</td>
                    <td className="px-3 py-2 text-right">{item.quantity}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(item.unitPrice)}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatMoney(item.subtotal)}</td>
                    <td className="px-3 py-2 text-center"><Badge tone={ist.tone}>{ist.label}</Badge></td>
                    <td className="px-3 py-2">
                      {item.status !== "COMPLETED" && item.status !== "CANCELLED" && (
                        <Button variant="ghost" size="sm" onClick={() => handleItemStatus(item.id, "COMPLETED")} disabled={loading}>
                          ✓
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-300 font-semibold">
                <td colSpan={5} className="px-3 py-2 text-right">Total:</td>
                <td className="px-3 py-2 text-right">{formatMoney(total)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {/* Status actions */}
      {transitions.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Cambiar estado</h3>
          <div className="flex flex-wrap gap-2">
            {transitions.map((s) => {
              const t = STATUS_CONFIG[s] ?? { label: s, tone: "slate" as const };
              return (
                <Button key={s} variant={s === "ACCEPTED" ? "primary" : "secondary"} size="sm"
                  onClick={() => handleStatusChange(s)} disabled={loading}>
                  {t.label}
                </Button>
              );
            })}
          </div>
        </Card>
      )}

      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => router.back()}>← Volver</Button>
      </div>
    </div>
  );
}
