"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CashSummaryCards } from "@/components/cashier/cash-summary-cards";
import { OpenCloseCashModal } from "@/components/cashier/open-close-cash-modal";
import { PaymentModal } from "@/components/cashier/payment-modal";
import { ReceiptModal } from "@/components/cashier/receipt-modal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Lock, Unlock, Receipt, Search } from "lucide-react";
import { formatMoney, formatDate } from "@/lib/utils";

interface CashierPayment {
  id: string;
  receiptNumber: number;
  date: Date | string;
  amount: number | string;
  reference?: string | null;
  observations?: string | null;
  patient: {
    firstName: string;
    lastName: string;
    documentNumber?: string | null;
    historyNumber: string;
  };
  method: {
    name: string;
  };
  receivedBy?: {
    fullName: string;
  } | null;
}

interface Props {
  summary: {
    register: {
      id: string;
      status: "OPEN" | "CLOSED";
      openingAmount: number;
      closingAmount: number | null;
      expectedAmount: number | null;
      openedAt: string;
      closedAt: string | null;
      notes: string | null;
    } | null;
    totalCollected: number;
    cashCollected: number;
    expectedCashInBox: number;
    transactionCount: number;
    byMethod: Array<{
      name: string;
      amount: number;
      count: number;
    }>;
  };
  payments: CashierPayment[];
  patients: Array<{ id: string; firstName: string; lastName: string; historyNumber: string }>;
  methods: Array<{ id: string; name: string }>;
}

export function CashierClient({ summary, payments, patients, methods }: Props) {
  const router = useRouter();
  const [modalMode, setModalMode] = useState<"open" | "close" | "payment" | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<CashierPayment | null>(null);
  const [search, setSearch] = useState("");

  const isOpen = summary.register?.status === "OPEN";

  const handleRefresh = () => {
    setModalMode(null);
    router.refresh();
  };

  const filteredPayments = payments.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const patientName = `${p.patient.firstName} ${p.patient.lastName}`.toLowerCase();
    const receiptStr = `rec-${p.receiptNumber}`.toLowerCase();
    return patientName.includes(q) || receiptStr.includes(q) || p.method.name.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Barra de Acciones Principales */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {isOpen ? (
            <Button
              variant="outline"
              onClick={() => setModalMode("close")}
              className="border-amber-500 text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30"
            >
              <Lock className="h-4 w-4 mr-2 text-amber-600" />
              Cerrar / Arquear Caja
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => setModalMode("open")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Unlock className="h-4 w-4 mr-2" />
              Abrir Caja del Día
            </Button>
          )}
        </div>

        <Button
          variant="primary"
          onClick={() => setModalMode("payment")}
          disabled={!isOpen}
          title={!isOpen ? "Debe abrir la caja para registrar cobros" : ""}
        >
          <Plus className="h-4 w-4 mr-2" />
          Registrar Cobro
        </Button>
      </div>

      {/* Tarjetas de Resumen */}
      <CashSummaryCards summary={summary} />

      {/* Historial de Pagos y Cobros */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Pagos y Movimientos de Caja
            </h3>
            <p className="text-xs text-zinc-500">Historial de recibos emitidos recientemente</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por paciente, N° recibo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-cyan-600"
            />
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="text-center py-12 text-zinc-400">
            <Receipt className="h-10 w-10 mx-auto mb-2 opacity-40" />
            <p className="font-semibold text-sm">No se registraron cobros</p>
            <p className="text-xs">Los pagos procesados aparecerán en esta lista.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Recibo</th>
                  <th className="py-3 px-3">Fecha y Hora</th>
                  <th className="py-3 px-3">Paciente</th>
                  <th className="py-3 px-3">Método</th>
                  <th className="py-3 px-3">Atendido por</th>
                  <th className="py-3 px-3 text-right">Monto</th>
                  <th className="py-3 px-3 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="py-3 px-3 font-mono font-bold text-cyan-700 dark:text-cyan-400">
                      REC-{p.receiptNumber.toString().padStart(6, "0")}
                    </td>
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 text-xs">
                      {formatDate(new Date(p.date))}
                    </td>
                    <td className="py-3 px-3 font-medium text-zinc-900 dark:text-zinc-100">
                      {p.patient.firstName} {p.patient.lastName}
                      <span className="block text-xs text-zinc-400">HC: {p.patient.historyNumber}</span>
                    </td>
                    <td className="py-3 px-3">
                      <Badge tone="slate">{p.method.name}</Badge>
                      {p.reference && (
                        <span className="block text-xs text-zinc-400 mt-0.5">{p.reference}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-zinc-500">
                      {p.receivedBy?.fullName || "Caja"}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-zinc-900 dark:text-zinc-100">
                      {formatMoney(Number(p.amount))}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedReceipt(p)}
                        title="Ver / Imprimir Comprobante"
                      >
                        <Receipt className="h-3.5 w-3.5 mr-1" />
                        Recibo
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modales */}
      {modalMode === "open" && (
        <OpenCloseCashModal
          mode="open"
          onClose={() => setModalMode(null)}
          onSuccess={handleRefresh}
        />
      )}

      {modalMode === "close" && (
        <OpenCloseCashModal
          mode="close"
          expectedAmount={summary.expectedCashInBox}
          onClose={() => setModalMode(null)}
          onSuccess={handleRefresh}
        />
      )}

      {modalMode === "payment" && (
        <PaymentModal
          patients={patients}
          methods={methods}
          onClose={() => setModalMode(null)}
          onSuccess={(newPayment) => {
            handleRefresh();
            setSelectedReceipt(newPayment as unknown as CashierPayment);
          }}
        />
      )}

      {selectedReceipt && (
        <ReceiptModal
          payment={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
}
