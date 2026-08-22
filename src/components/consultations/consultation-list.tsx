"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { listConsultationsAction } from "@/server/actions/consultation.actions";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Consultation {
  id: string;
  reason: string | null;
  date: string;
  patient: { id: string; firstName: string; lastName: string; historyNumber: string };
  professional: { firstName: string; lastName: string };
  symptoms: Array<{ id: string }>;
  diagnoses: Array<{ id: string }>;
}

export function ConsultationList() {
  const router = useRouter();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await listConsultationsAction({});
        if (!cancelled) {
          if (result.ok && result.data) {
            setConsultations(result.data as Consultation[]);
          } else {
            setError(result.message ?? "Error al cargar consultas");
          }
        }
      } catch {
        if (!cancelled) setError("Error al cargar consultas");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (!search) return consultations;
    const s = search.toLowerCase();
    return consultations.filter((c) =>
      c.patient.firstName.toLowerCase().includes(s) ||
      c.patient.lastName.toLowerCase().includes(s) ||
      c.patient.historyNumber.toLowerCase().includes(s) ||
      (c.reason ?? "").toLowerCase().includes(s)
    );
  }, [consultations, search]);

  if (loading) return <div className="p-6">Cargando consultas...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Input
          type="text"
          placeholder="Buscar por paciente, historia o motivo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-slate-400 text-lg">No hay consultas registradas</p>
          <p className="text-slate-400 text-sm mt-1">Registra la primera consulta de un paciente</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-slate-600">Fecha</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Paciente</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Profesional</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Motivo</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Síntomas</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Dx</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                  onClick={() => router.push(`/historial-clinico/${c.id}`)}>
                  <td className="px-4 py-3 text-slate-700">
                    {new Date(c.date).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-slate-900">{c.patient.lastName}, {c.patient.firstName}</span>
                    <span className="text-slate-400 ml-2">#{c.patient.historyNumber}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.professional.firstName} {c.professional.lastName}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{c.reason ?? "—"}</td>
                  <td className="px-4 py-3"><Badge tone="blue">{c.symptoms.length}</Badge></td>
                  <td className="px-4 py-3"><Badge tone="purple">{c.diagnoses.length}</Badge></td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm">Ver</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
