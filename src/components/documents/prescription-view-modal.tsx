"use client";

import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface PrescriptionData {
  id: string;
  date: Date | string;
  recommendations: string | null;
  warnings: string | null;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    documentNumber: string | null;
    historyNumber: string;
  };
  professional: {
    id: string;
    firstName: string;
    lastName: string;
    registrationNumber: string | null;
  };
  items: Array<{
    id: string;
    medicationName: string;
    presentation?: string | null;
    concentration?: string | null;
    dose?: string | null;
    frequency?: string | null;
    duration?: string | null;
    route?: string | null;
    instructions?: string | null;
  }>;
}

interface Props {
  prescription: PrescriptionData;
  clinicName?: string;
  onClose: () => void;
}

export function PrescriptionViewModal({
  prescription,
  clinicName = "Clínica Odontológica",
  onClose,
}: Props) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-3xl rounded-xl bg-white p-8 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 my-8 print:border-none print:shadow-none print:m-0 print:p-6 print:text-black">
        {/* Header no imprimible con botones */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800 print:hidden mb-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Detalle de Receta Médica
          </h2>
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1.5" />
              Imprimir
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Formato Membretado de la Receta */}
        <div className="space-y-6">
          {/* Membrete */}
          <div className="flex justify-between items-start border-b-2 border-cyan-600 pb-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-cyan-800 dark:text-cyan-400 print:text-cyan-800">
                {clinicName}
              </h1>
              <p className="text-xs text-zinc-500 print:text-zinc-600">
                Atención Odontológica Especializada
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-1 rounded-md bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 font-bold text-xs uppercase tracking-wider print:bg-zinc-100 print:text-black">
                Receta Médica
              </span>
              <p className="text-xs text-zinc-500 mt-1">
                Fecha: {formatDate(new Date(prescription.date))}
              </p>
            </div>
          </div>

          {/* Datos del Paciente y Profesional */}
          <div className="grid grid-cols-2 gap-4 bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 print:bg-zinc-50 print:border-zinc-300">
            <div>
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide">Paciente</p>
              <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100 print:text-black">
                {prescription.patient.firstName} {prescription.patient.lastName}
              </p>
              <p className="text-xs text-zinc-500">
                N° Historia: {prescription.patient.historyNumber} | Documento:{" "}
                {prescription.patient.documentNumber || "S/D"}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide">
                Profesional Tratante
              </p>
              <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100 print:text-black">
                Dr(a). {prescription.professional.firstName} {prescription.professional.lastName}
              </p>
              <p className="text-xs text-zinc-500">
                {prescription.professional.registrationNumber
                  ? `Matrícula / Colegiatura: ${prescription.professional.registrationNumber}`
                  : "Odontólogo General"}
              </p>
            </div>
          </div>

          {/* Lista de Medicamentos Indicados */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-400 border-b border-zinc-200 dark:border-zinc-800 pb-1">
              Rp. / Prescripción Farmacológica
            </h3>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {prescription.items.map((item, idx) => (
                <div key={item.id || idx} className="py-3 space-y-1">
                  <div className="flex justify-between items-baseline">
                    <span className="font-bold text-base text-zinc-900 dark:text-zinc-100 print:text-black">
                      {idx + 1}. {item.medicationName}{" "}
                      {item.concentration ? `(${item.concentration})` : ""}
                    </span>
                    <span className="text-xs font-medium text-zinc-500 print:text-zinc-700">
                      {item.presentation || "Comprimidos"} — Dosis: {item.dose || "1"}
                    </span>
                  </div>

                  <p className="text-sm text-zinc-700 dark:text-zinc-300 print:text-zinc-800 pl-4 border-l-2 border-cyan-500">
                    <span className="font-semibold">Tomar:</span> {item.frequency || "Cada 8h"} por{" "}
                    {item.duration || "5 días"}.
                    {item.instructions ? ` (${item.instructions})` : ""}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Indicaciones y Advertencias */}
          {(prescription.recommendations || prescription.warnings) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {prescription.recommendations && (
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded border border-zinc-200 dark:border-zinc-800 text-xs">
                  <span className="font-bold block text-zinc-700 dark:text-zinc-300 mb-1">
                    Indicaciones Generales:
                  </span>
                  <p className="text-zinc-600 dark:text-zinc-400 whitespace-pre-line">
                    {prescription.recommendations}
                  </p>
                </div>
              )}
              {prescription.warnings && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 rounded border border-red-200 dark:border-red-900/40 text-xs">
                  <span className="font-bold block text-red-700 dark:text-red-400 mb-1">
                    Advertencias / Precauciones:
                  </span>
                  <p className="text-red-600 dark:text-red-300 whitespace-pre-line">
                    {prescription.warnings}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Firma y Sello */}
          <div className="pt-16 pb-4 flex justify-end">
            <div className="text-center w-64 border-t border-zinc-400 pt-2">
              <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 print:text-black">
                Dr(a). {prescription.professional.firstName} {prescription.professional.lastName}
              </p>
              <p className="text-xs text-zinc-500">Firma y Sello Profesional</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
