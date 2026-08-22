"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X, Lock, Unlock } from "lucide-react";
import { openCashRegisterAction, closeCashRegisterAction } from "@/server/actions/finance.actions";

interface Props {
  mode: "open" | "close";
  expectedAmount?: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function OpenCloseCashModal({ mode, expectedAmount = 0, onClose, onSuccess }: Props) {
  const [amount, setAmount] = useState(mode === "close" ? expectedAmount.toString() : "0");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOpenMode = mode === "open";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (isNaN(num) || num < 0) {
      setError("Indica un monto válido mayor o igual a 0");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = isOpenMode
        ? await openCashRegisterAction({ openingAmount: num, notes })
        : await closeCashRegisterAction({ closingAmount: num, notes });

      if (!res.ok) {
        setError(res.message || "Error al procesar la caja");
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
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            {isOpenMode ? (
              <Unlock className="h-5 w-5 text-emerald-600" />
            ) : (
              <Lock className="h-5 w-5 text-amber-600" />
            )}
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              {isOpenMode ? "Apertura de Caja Diaria" : "Cierre y Arqueo de Caja"}
            </h2>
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
          <Field
            label={
              isOpenMode
                ? "Monto inicial en gaveta (Fondo de apertura)"
                : "Monto real contado en gaveta (Cierre)"
            }
          >
            <Input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              autoFocus
            />
          </Field>

          {!isOpenMode && expectedAmount !== undefined && (
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-500">Monto esperado según sistema:</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  ${expectedAmount.toFixed(2)}
                </span>
              </div>
              {Number(amount) !== expectedAmount && !isNaN(Number(amount)) && (
                <div className="flex justify-between font-semibold pt-1 border-t border-zinc-200 dark:border-zinc-700">
                  <span className={Number(amount) < expectedAmount ? "text-red-500" : "text-emerald-500"}>
                    {Number(amount) < expectedAmount ? "Diferencia (Faltante):" : "Diferencia (Sobrante):"}
                  </span>
                  <span className={Number(amount) < expectedAmount ? "text-red-600" : "text-emerald-600"}>
                    ${(Number(amount) - expectedAmount).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          )}

          <Field label="Observaciones o notas">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalle cualquier novedad del turno o cuadre..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              {isOpenMode ? "Abrir Caja" : "Confirmar Cierre"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
