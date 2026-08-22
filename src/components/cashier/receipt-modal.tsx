"use client";

import { Button } from "@/components/ui/button";
import { Printer, X, CheckCircle2 } from "lucide-react";
import { formatMoney, formatDate } from "@/lib/utils";

interface PaymentReceiptData {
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
  payment: PaymentReceiptData;
  clinicName?: string;
  onClose: () => void;
}

export function ReceiptModal({ payment, clinicName = "Clínica Odontológica", onClose }: Props) {
  const handlePrint = () => {
    window.print();
  };

  const padReceiptNumber = (num: number) => {
    return num.toString().padStart(6, "0");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-lg rounded-xl bg-white p-8 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 my-8 print:border-none print:shadow-none print:m-0 print:p-6 print:text-black">
        {/* Barra superior de acciones (no se imprime) */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800 print:hidden mb-6">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <span className="font-semibold text-sm">Pago Registrado</span>
          </div>
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1.5" />
              Imprimir Comprobante
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Comprobante de Caja Estilizado */}
        <div className="space-y-5 border-2 border-dashed border-zinc-300 dark:border-zinc-700 p-6 rounded-xl print:border-zinc-400">
          <div className="text-center pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-xl font-bold uppercase tracking-tight text-zinc-900 dark:text-zinc-100 print:text-black">
              {clinicName}
            </h2>
            <p className="text-xs text-zinc-500">Comprobante de Pago / Recibo de Caja</p>
            <p className="mt-2 font-mono font-bold text-base text-cyan-700 dark:text-cyan-400 print:text-black">
              N° REC-{padReceiptNumber(payment.receiptNumber)}
            </p>
          </div>

          <div className="text-xs space-y-2 text-zinc-600 dark:text-zinc-400 print:text-zinc-800">
            <div className="flex justify-between">
              <span className="text-zinc-500">Fecha y Hora:</span>
              <span className="font-semibold">{formatDate(new Date(payment.date))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Paciente:</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100 print:text-black">
                {payment.patient.firstName} {payment.patient.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">N° Historia / Doc:</span>
              <span>
                HC: {payment.patient.historyNumber} | Doc: {payment.patient.documentNumber || "S/D"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Método de Pago:</span>
              <span className="font-semibold">{payment.method.name}</span>
            </div>
            {payment.reference && (
              <div className="flex justify-between">
                <span className="text-zinc-500">Referencia:</span>
                <span>{payment.reference}</span>
              </div>
            )}
            {payment.observations && (
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500 block mb-0.5">Concepto:</span>
                <span className="italic">{payment.observations}</span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t-2 border-zinc-800 dark:border-zinc-200">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 print:text-black">
                Total Pagado:
              </span>
              <span className="text-2xl font-black text-cyan-800 dark:text-cyan-300 print:text-black">
                {formatMoney(Number(payment.amount))}
              </span>
            </div>
          </div>

          <div className="pt-6 text-center text-xs text-zinc-400">
            <p>Atendido por: {payment.receivedBy?.fullName || "Caja General"}</p>
            <p className="mt-1">¡Gracias por su preferencia!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
