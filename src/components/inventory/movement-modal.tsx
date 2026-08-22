"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X, ArrowUpDown } from "lucide-react";
import { recordMovementAction } from "@/server/actions/inventory.actions";

interface MovementItem {
  id: string;
  code: string;
  name: string;
  unit: string;
  stock: number | string;
}

interface Props {
  items: MovementItem[];
  preselectedItemId?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function MovementModal({ items, preselectedItemId, onClose, onSuccess }: Props) {
  const [itemId, setItemId] = useState(preselectedItemId || (items[0]?.id ?? ""));
  const [type, setType] = useState<"IN" | "OUT" | "CLINICAL_USE" | "ADJUSTMENT" | "EXPIRATION" | "LOSS">("IN");
  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedItem = items.find((it) => it.id === itemId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      setError("La cantidad debe ser mayor a 0");
      return;
    }
    if (!reason.trim()) {
      setError("Debe ingresar el motivo del movimiento");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await recordMovementAction({
        itemId,
        type,
        quantity: qty,
        unitCost: unitCost ? Number(unitCost) : undefined,
        reason,
      });

      if (!res.ok) {
        setError(res.message || "Error al registrar el movimiento");
        return;
      }
      onSuccess();
    } catch {
      setError("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400">
              <ArrowUpDown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Registrar Movimiento de Kardex
              </h2>
              <p className="text-xs text-zinc-500">Entrada, salida, uso clínico o ajuste de stock</p>
            </div>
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
          <Field label="Insumo / Producto">
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              required
            >
              <option value="">Seleccione insumo...</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  [{it.code}] {it.name} (Stock actual: {Number(it.stock)} {it.unit})
                </option>
              ))}
            </select>
          </Field>

          {selectedItem && (
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg text-xs flex justify-between">
              <span className="text-zinc-500">Stock Actual en Clínica:</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                {Number(selectedItem.stock)} {selectedItem.unit}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Tipo de Movimiento">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="IN">➕ Entrada / Compra</option>
                <option value="CLINICAL_USE">🦷 Uso Clínico / Atención</option>
                <option value="OUT">➖ Salida Regular</option>
                <option value="ADJUSTMENT">⚖️ Ajuste Manual (Conteo Físico)</option>
                <option value="EXPIRATION">⚠️ Merma por Vencimiento</option>
                <option value="LOSS">❌ Pérdida / Deterioro</option>
              </select>
            </Field>

            <Field label="Cantidad">
              <Input
                type="number"
                step="1"
                min="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                autoFocus
              />
            </Field>
          </div>

          {type === "IN" && (
            <Field label="Costo Unitario ($) (Opcional si cambió el precio)">
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
              />
            </Field>
          )}

          <Field label="Motivo / Justificación / Factura">
            <Input
              placeholder="Ej. Factura #4928 de Dental Medical / Consumo en cirugía de implantes"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Registrar Movimiento
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
