"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X, DollarSign } from "lucide-react";
import { createPaymentAction } from "@/server/actions/finance.actions";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  historyNumber: string;
}

interface PaymentMethod {
  id: string;
  name: string;
}

interface Props {
  patients: Patient[];
  methods: PaymentMethod[];
  preselectedPatientId?: string;
  onClose: () => void;
  onSuccess: (payment: Record<string, unknown>) => void;
}

export function PaymentModal({
  patients,
  methods,
  preselectedPatientId,
  onClose,
  onSuccess,
}: Props) {
  const [patientId, setPatientId] = useState(preselectedPatientId || (patients[0]?.id ?? ""));
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [observations, setObservations] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (isNaN(num) || num <= 0) {
      setError("Indica un monto válido mayor a 0");
      return;
    }
    if (!patientId) {
      setError("Selecciona el paciente");
      return;
    }
    if (!methodId) {
      setError("Selecciona el método de pago");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await createPaymentAction({
        patientId,
        methodId,
        amount: num,
        reference,
        observations,
      });

      if (!res.ok) {
        setError(res.message || "Error al registrar el cobro");
        return;
      }
      if (res.data) {
        onSuccess(res.data as Record<string, unknown>);
      } else {
        onSuccess({});
      }
    } catch {
      setError("Error inesperado al registrar el cobro");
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
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Registrar Cobro / Pago
              </h2>
              <p className="text-xs text-zinc-500">Emisión automática de recibo de caja</p>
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
          <Field label="Paciente">
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              required
            >
              <option value="">Seleccione un paciente...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} (HC: {p.historyNumber})
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Monto a Cobrar ($)">
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                autoFocus
              />
            </Field>

            <Field label="Método de Pago">
              <select
                value={methodId}
                onChange={(e) => setMethodId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                required
              >
                {methods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="N° de Referencia / Voucher (opcional)">
            <Input
              placeholder="Ej. Transf. #94827 o Auth Visa #3810"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </Field>

          <Field label="Concepto / Observaciones">
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Ej. Abono a tratamiento de ortodoncia / profilaxis dental..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Registrar Cobro
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
