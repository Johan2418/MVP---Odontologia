"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface PatientData {
  id: string;
  historyNumber: string;
  firstName: string;
  lastName: string;
  sex: string | null;
  documentNumber: string | null;
  phone: string | null;
  email: string | null;
  active: boolean;
  createdAt: string;
  allergies: Array<{ id: string; allergen: string; severity: string }>;
  appointments: Array<{ id: string; startAt: string; status: string }>;
  _count: {
    appointments: number;
    consultations: number;
    treatmentPlans: number;
  };
}

interface PaginatedData {
  patients: PatientData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const SEVERITY_TONE: Record<string, "amber" | "red" | "slate"> = {
  MILD: "amber",
  MODERATE: "red",
  SEVERE: "red",
};

interface Props {
  initialData: PaginatedData;
  initialSearch: string;
}

export function PatientsListClient({ initialData, initialSearch }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(initialSearch);

  const updateSearch = useCallback((q: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (q) {
      params.set("q", q);
    } else {
      params.delete("q");
    }
    params.delete("page");
    router.push(`/pacientes?${params.toString()}`);
  }, [router, searchParams]);

  const goToPage = useCallback((p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (p > 1) {
      params.set("page", String(p));
    } else {
      params.delete("page");
    }
    router.push(`/pacientes?${params.toString()}`);
  }, [router, searchParams]);

  const { patients, total, page, totalPages } = initialData;

  return (
    <div className="space-y-4">
      {/* Búsqueda */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateSearch(searchInput);
        }}
        className="flex gap-3"
      >
        <div className="flex-1">
          <Input
            placeholder="Buscar por nombre, documento, teléfono o correo..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </form>

      {patients.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
          <p className="text-lg mb-1">No se encontraron pacientes</p>
          <p className="text-sm">{initialSearch ? "Intente con otros términos de búsqueda" : "Registre el primer paciente de la clínica"}</p>
        </div>
      ) : (
        <>
          {/* Tabla */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Historia</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paciente</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Documento</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contacto</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alergias</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Citas</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-blue-600">{p.historyNumber}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{p.lastName}, {p.firstName}</div>
                      {p.sex && <div className="text-xs text-gray-500">{p.sex === "M" ? "Masculino" : "Femenino"}</div>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{p.documentNumber ?? "—"}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{p.phone ?? "—"}</div>
                      {p.email && <div className="text-xs text-gray-400">{p.email}</div>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {p.allergies.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {p.allergies.slice(0, 2).map((a) => (
                            <Badge key={a.id} tone={SEVERITY_TONE[a.severity] ?? "slate"}>
                              {a.allergen}
                            </Badge>
                          ))}
                          {p.allergies.length > 2 && (
                            <Badge tone="slate">+{p.allergies.length - 2}</Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{p._count.appointments}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge tone={p.active ? "green" : "red"}>{p.active ? "Activo" : "Inactivo"}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <Link href={`/pacientes/${p.id}`} className="text-blue-600 hover:text-blue-900">Ver</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Mostrando {(page - 1) * 15 + 1} a {Math.min(page * 15, total)} de {total} pacientes
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => goToPage(page - 1)} disabled={page === 1}>
                  Anterior
                </Button>
                <Button variant="secondary" onClick={() => goToPage(page + 1)} disabled={page === totalPages}>
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
