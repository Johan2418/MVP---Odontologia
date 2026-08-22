"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/utils";
import { DollarSign, Wallet, CreditCard, ArrowDownRight, Clock } from "lucide-react";

interface CashSummary {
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
}

interface Props {
  summary: CashSummary;
}

export function CashSummaryCards({ summary }: Props) {
  const isOpen = summary.register?.status === "OPEN";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Estado de la Caja */}
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Estado de Caja (Hoy)
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Badge tone={isOpen ? "green" : "red"}>
                {isOpen ? "Caja Abierta" : "Caja Cerrada"}
              </Badge>
            </div>
            <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {summary.register
                ? `Apertura: ${new Date(summary.register.openedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                : "Sin apertura hoy"}
            </p>
          </div>
          <div className="rounded-xl bg-cyan-50 p-3 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-400">
            <Wallet className="h-6 w-6" />
          </div>
        </Card>

        {/* Monto Inicial en Caja */}
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Monto Inicial
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {formatMoney(summary.register?.openingAmount ?? 0)}
            </p>
            <p className="text-xs text-zinc-400 mt-1">Fondo de sencillo</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            <DollarSign className="h-6 w-6" />
          </div>
        </Card>

        {/* Total Cobrado Hoy */}
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Total Cobrado Hoy
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {formatMoney(summary.totalCollected)}
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              {summary.transactionCount} {summary.transactionCount === 1 ? "cobro" : "cobros"} registrados
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
            <ArrowDownRight className="h-6 w-6" />
          </div>
        </Card>

        {/* Efectivo Esperado en Gaveta */}
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Efectivo Esperado
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {formatMoney(summary.expectedCashInBox)}
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Inicial ({formatMoney(summary.register?.openingAmount ?? 0)}) + Efectivo ({formatMoney(summary.cashCollected)})
            </p>
          </div>
          <div className="rounded-xl bg-violet-50 p-3 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400">
            <CreditCard className="h-6 w-6" />
          </div>
        </Card>
      </div>

      {/* Desglose por Método de Pago */}
      {summary.byMethod.length > 0 && (
        <Card className="p-4 bg-zinc-50/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-500 mb-3">
            Desglose por método de pago:
          </p>
          <div className="flex flex-wrap gap-4">
            {summary.byMethod.map((m) => (
              <div
                key={m.name}
                className="flex items-center gap-2 bg-white dark:bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm"
              >
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">{m.name}:</span>
                <span className="font-bold text-cyan-700 dark:text-cyan-400">{formatMoney(m.amount)}</span>
                <span className="text-xs text-zinc-400">({m.count})</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
