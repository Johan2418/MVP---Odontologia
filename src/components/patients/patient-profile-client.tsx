"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { PrescriptionModal } from "@/components/documents/prescription-modal";
import { PrescriptionViewModal } from "@/components/documents/prescription-view-modal";
import { ClinicalOrderModal } from "@/components/documents/clinical-order-modal";
import { ConsentModal } from "@/components/documents/consent-modal";
import { PaymentModal } from "@/components/cashier/payment-modal";
import { ReceiptModal } from "@/components/cashier/receipt-modal";
import {
  addAllergyAction,
  removeAllergyAction,
  addMedicationAction,
  removeMedicationAction,
  getPatientAction,
  getPatientTimelineAction,
} from "@/server/actions/patient.actions";
import { updateConsentStatusAction } from "@/server/actions/document.actions";
import { formatMoney, formatDate } from "@/lib/utils";
import { Plus, Printer, FileText, CheckCircle2, DollarSign, Receipt } from "lucide-react";

type TabId = "resumen" | "historial" | "recetas" | "documentos" | "pagos";

const TABS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: "resumen", label: "Resumen", icon: "📋" },
  { id: "historial", label: "Historial y Timeline", icon: "🏥" },
  { id: "recetas", label: "Recetas Médicas", icon: "💊" },
  { id: "documentos", label: "Órdenes y Consentimientos", icon: "📁" },
  { id: "pagos", label: "Cargos y Pagos", icon: "💰" },
];

const SEVERITY_LABELS: Record<string, string> = {
  MILD: "Leve",
  MODERATE: "Moderada",
  SEVERE: "Grave",
};

const SEVERITY_TONE: Record<string, "amber" | "red"> = {
  MILD: "amber",
  MODERATE: "red",
  SEVERE: "red",
};

interface PatientData {
  id: string;
  historyNumber: string;
  firstName: string;
  lastName: string;
  documentType: string | null;
  documentNumber: string | null;
  birthDate: string | null;
  sex: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  occupation: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  insurer: string | null;
  policyNumber: string | null;
  generalObservations: string | null;
  active: boolean;
  createdAt: string;
  allergies: Array<{ id: string; allergen: string; severity: string; reaction: string | null; observations: string | null }>;
  medications: Array<{ id: string; name: string; dose: string | null; frequency: string | null; reason: string | null; active: boolean }>;
  medicalHistory: Array<{ id: string; condition: { name: string; category: string }; details: string | null; sinceDate: string | null }>;
  habits: Array<{ id: string; habitType: string; value: string | null }>;
  odontologicalHistory: Record<string, unknown> | null;
  preferredProfessional: { firstName: string; lastName: string } | null;
  _count: { appointments: number; consultations: number; treatmentPlans: number; diagnoses: number; documents: number };
}

interface TimelineEvent {
  id: string;
  date: string;
  type: string;
  label: string;
  detail: string;
  status?: string;
}

interface PrescriptionItemInfo {
  id: string;
  medicationName: string;
  presentation?: string | null;
  concentration?: string | null;
  dose?: string | null;
  frequency?: string | null;
  duration?: string | null;
  route?: string | null;
  instructions?: string | null;
}

interface PrescriptionInfo {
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
  items: PrescriptionItemInfo[];
}

interface ClinicalOrderInfo {
  id: string;
  date: Date | string;
  type: string;
  title: string;
  content: string | null;
  professional: { firstName: string; lastName: string };
}

interface InformedConsentInfo {
  id: string;
  date: Date | string;
  procedureName: string;
  status: string;
  observations: string | null;
  professional: { firstName: string; lastName: string };
}

interface ChargeInfo {
  id: string;
  description: string;
  createdAt: Date | string;
  total: number | string;
  balance: number | string;
  status: string;
}

interface PaymentInfo {
  id: string;
  receiptNumber: number;
  date: Date | string;
  amount: number | string;
  reference?: string | null;
  observations?: string | null;
  method: { name: string };
  patient: {
    firstName: string;
    lastName: string;
    documentNumber?: string | null;
    historyNumber: string;
  };
  receivedBy?: { fullName: string } | null;
}

interface Props {
  patient: PatientData;
  timeline: TimelineEvent[];
  prescriptions?: PrescriptionInfo[];
  clinicalOrders?: ClinicalOrderInfo[];
  informedConsents?: InformedConsentInfo[];
  charges?: ChargeInfo[];
  payments?: PaymentInfo[];
  professionals?: Array<{ id: string; firstName: string; lastName: string }>;
  paymentMethods?: Array<{ id: string; name: string }>;
}

export function PatientProfileClient({
  patient: initialPatient,
  timeline: initialTimeline,
  prescriptions = [],
  clinicalOrders = [],
  informedConsents = [],
  charges = [],
  payments = [],
  professionals = [],
  paymentMethods = [],
}: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("resumen");
  const [patient, setPatient] = useState<PatientData>(initialPatient);
  const [timeline, setTimeline] = useState<TimelineEvent[]>(initialTimeline);
  const [error, setError] = useState<string | null>(null);

  const [showAllergyForm, setShowAllergyForm] = useState(false);
  const [allergyForm, setAllergyForm] = useState({ allergen: "", reaction: "", severity: "MODERATE", observations: "" });
  const [showMedicationForm, setShowMedicationForm] = useState(false);
  const [medicationForm, setMedicationForm] = useState({ name: "", dose: "", frequency: "", reason: "" });
  const [actionLoading, setActionLoading] = useState(false);

  // Modales de Documentos & Pagos
  const [modalMode, setModalMode] = useState<"prescription" | "order" | "consent" | "payment" | null>(null);
  const [viewingPrescription, setViewingPrescription] = useState<PrescriptionInfo | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<PaymentInfo | null>(null);

  const refreshData = useCallback(async () => {
    const [patientResult, timelineResult] = await Promise.all([
      getPatientAction(patient.id),
      getPatientTimelineAction(patient.id),
    ]);
    if (patientResult.ok && patientResult.data) {
      const p = patientResult.data as PatientData;
      setPatient(p);
    }
    if (timelineResult.ok && timelineResult.data) {
      setTimeline(timelineResult.data as TimelineEvent[]);
    }
    router.refresh();
  }, [patient.id, router]);

  const handleAddAllergy = async () => {
    if (!allergyForm.allergen.trim()) return;
    setActionLoading(true);
    try {
      const result = await addAllergyAction(patient.id, allergyForm);
      if (result.ok) {
        setShowAllergyForm(false);
        setAllergyForm({ allergen: "", reaction: "", severity: "MODERATE", observations: "" });
        await refreshData();
      } else {
        setError(result.message);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveAllergy = async (allergyId: string) => {
    if (!confirm("¿Eliminar esta alergia?")) return;
    const result = await removeAllergyAction(allergyId);
    if (result.ok) await refreshData();
  };

  const handleAddMedication = async () => {
    if (!medicationForm.name.trim()) return;
    setActionLoading(true);
    try {
      const result = await addMedicationAction(patient.id, medicationForm);
      if (result.ok) {
        setShowMedicationForm(false);
        setMedicationForm({ name: "", dose: "", frequency: "", reason: "" });
        await refreshData();
      } else {
        setError(result.message);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMedication = async (medicationId: string) => {
    if (!confirm("¿Eliminar este medicamento?")) return;
    const result = await removeMedicationAction(medicationId);
    if (result.ok) await refreshData();
  };

  const handleSignConsent = async (consentId: string) => {
    if (!confirm("¿Registrar como firmado por el paciente?")) return;
    const res = await updateConsentStatusAction(consentId, "SIGNED");
    if (res.ok) {
      await refreshData();
    }
  };

  const p = patient;
  const fullName = `${p.firstName} ${p.lastName}`;
  const formattedBirthDate = p.birthDate
    ? new Date(p.birthDate).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <div className="space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      {/* Encabezado del paciente */}
      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-cyan-100 dark:bg-cyan-950 flex items-center justify-center">
              <span className="text-2xl font-bold text-cyan-700 dark:text-cyan-400">
                {p.firstName[0]}{p.lastName[0]}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                {fullName}
              </h2>
              <p className="text-sm text-zinc-500">
                Historia: {p.historyNumber} | {p.documentType || "Doc"}: {p.documentNumber ?? "—"}
              </p>
              <div className="flex items-center gap-4 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {formattedBirthDate && <span>Nac.: {formattedBirthDate}</span>}
                {p.phone && <span>📞 {p.phone}</span>}
                {p.email && <span>✉️ {p.email}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => router.push(`/pacientes/${p.id}/editar`)}>
              Editar
            </Button>
            <Badge tone={p.active ? "green" : "red"}>
              {p.active ? "Activo" : "Inactivo"}
            </Badge>
          </div>
        </div>

        {/* Alertas de alergias */}
        {p.allergies.some((a) => a.severity === "SEVERE") && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg">
            <p className="text-sm font-medium text-red-800 dark:text-red-300">⚠️ ALERTA: Alergias graves</p>
            <ul className="text-sm text-red-700 dark:text-red-400 mt-1">
              {p.allergies
                .filter((a) => a.severity === "SEVERE")
                .map((a) => (
                  <li key={a.id}>• {a.allergen}{a.reaction ? ` (${a.reaction})` : ""}</li>
                ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Tabs */}
      <div className="border-b border-zinc-200 dark:border-zinc-800">
        <nav className="flex space-x-6 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-1 border-b-2 font-semibold text-sm whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-cyan-600 text-cyan-600 dark:text-cyan-400"
                  : "border-transparent text-zinc-500 hover:text-zinc-700"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Contenido de Tabs */}
      <div className="min-h-[400px]">
        {/* RESUMEN */}
        {activeTab === "resumen" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Datos Personales</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Dirección</dt>
                  <dd className="font-medium text-zinc-800 dark:text-zinc-200">{p.address ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Ocupación</dt>
                  <dd className="font-medium text-zinc-800 dark:text-zinc-200">{p.occupation ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Contacto de emergencia</dt>
                  <dd className="font-medium text-zinc-800 dark:text-zinc-200">{p.emergencyContactName ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Tel. emergencia</dt>
                  <dd className="font-medium text-zinc-800 dark:text-zinc-200">{p.emergencyContactPhone ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Aseguradora</dt>
                  <dd className="font-medium text-zinc-800 dark:text-zinc-200">{p.insurer ?? "—"}</dd>
                </div>
              </dl>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Alergias</h3>
                <Button size="sm" variant="secondary" onClick={() => setShowAllergyForm(!showAllergyForm)}>
                  {showAllergyForm ? "Cancelar" : "+ Agregar"}
                </Button>
              </div>
              {showAllergyForm && (
                <div className="mb-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg space-y-3">
                  <input
                    placeholder="Alérgeno *"
                    value={allergyForm.allergen}
                    onChange={(e) => setAllergyForm({ ...allergyForm, allergen: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Reacción"
                    value={allergyForm.reaction}
                    onChange={(e) => setAllergyForm({ ...allergyForm, reaction: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                  />
                  <select
                    value={allergyForm.severity}
                    onChange={(e) => setAllergyForm({ ...allergyForm, severity: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                  >
                    <option value="MILD">Leve</option>
                    <option value="MODERATE">Moderada</option>
                    <option value="SEVERE">Grave</option>
                  </select>
                  <Button onClick={handleAddAllergy} loading={actionLoading}>
                    Guardar
                  </Button>
                </div>
              )}
              {p.allergies.length === 0 ? (
                <p className="text-sm text-zinc-500">No tiene alergias registradas</p>
              ) : (
                <div className="space-y-2">
                  {p.allergies.map((a) => (
                    <div key={a.id} className="flex items-center justify-between p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded">
                      <div>
                        <span className="font-medium text-sm text-zinc-800 dark:text-zinc-200">{a.allergen}</span>
                        {a.reaction && <span className="text-xs text-zinc-400 ml-2">({a.reaction})</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={SEVERITY_TONE[a.severity] ?? "amber"}>
                          {SEVERITY_LABELS[a.severity] ?? a.severity}
                        </Badge>
                        <button onClick={() => handleRemoveAllergy(a.id)} className="text-red-500 hover:text-red-700 text-xs">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Medicamentos</h3>
                <Button size="sm" variant="secondary" onClick={() => setShowMedicationForm(!showMedicationForm)}>
                  {showMedicationForm ? "Cancelar" : "+ Agregar"}
                </Button>
              </div>
              {showMedicationForm && (
                <div className="mb-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg space-y-3">
                  <input
                    placeholder="Nombre *"
                    value={medicationForm.name}
                    onChange={(e) => setMedicationForm({ ...medicationForm, name: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Dosis"
                    value={medicationForm.dose}
                    onChange={(e) => setMedicationForm({ ...medicationForm, dose: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Frecuencia"
                    value={medicationForm.frequency}
                    onChange={(e) => setMedicationForm({ ...medicationForm, frequency: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm"
                  />
                  <Button onClick={handleAddMedication} loading={actionLoading}>
                    Guardar
                  </Button>
                </div>
              )}
              {p.medications.length === 0 ? (
                <p className="text-sm text-zinc-500">No toma medicamentos de uso continuo</p>
              ) : (
                <div className="space-y-2">
                  {p.medications.map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded">
                      <div>
                        <span className="font-medium text-sm text-zinc-800 dark:text-zinc-200">{m.name}</span>
                        {m.dose && <span className="text-xs text-zinc-400 ml-2">{m.dose}</span>}
                        {m.frequency && <span className="text-xs text-zinc-400 ml-2">({m.frequency})</span>}
                      </div>
                      <button onClick={() => handleRemoveMedication(m.id)} className="text-red-500 hover:text-red-700 text-xs">✕</button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Antecedentes Médicos</h3>
              {p.medicalHistory.length === 0 ? (
                <p className="text-sm text-zinc-500">No tiene antecedentes médicos registrados</p>
              ) : (
                <div className="space-y-2">
                  {p.medicalHistory.map((h) => (
                    <div key={h.id} className="p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded">
                      <div className="font-medium text-sm text-zinc-800 dark:text-zinc-200">{h.condition.name}</div>
                      <div className="text-xs text-zinc-400">{h.condition.category}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* TIMELINE */}
        {activeTab === "historial" && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-100">Historial Cronológico</h3>
            {timeline.length === 0 ? (
              <EmptyState title="Sin eventos" description="Este paciente no tiene eventos registrados" />
            ) : (
              <div className="space-y-4 border-l-2 border-zinc-200 dark:border-zinc-800 ml-3 pl-4">
                {timeline.map((event) => (
                  <div key={event.id} className="relative">
                    <div className="absolute -left-[23px] top-1.5 w-3 h-3 rounded-full bg-cyan-600 ring-4 ring-white dark:ring-zinc-900" />
                    <div className="flex items-baseline justify-between">
                      <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{event.label}</span>
                      <span className="text-xs text-zinc-400">{formatDate(new Date(event.date))}</span>
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">{event.detail}</p>
                    {event.status && (
                      <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                        {event.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* RECETAS MÉDICAS */}
        {activeTab === "recetas" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Recetas Médicas Emitidas</h3>
                <p className="text-xs text-zinc-500">Historial de recetas farmacológicas del paciente</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => setModalMode("prescription")}>
                <Plus className="h-4 w-4 mr-1.5" />
                Emitir Receta
              </Button>
            </div>

            {prescriptions.length === 0 ? (
              <Card className="p-12 text-center text-zinc-400">
                <FileText className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p className="font-semibold text-sm">Sin recetas médicas</p>
                <p className="text-xs">Haz clic en &quot;Emitir Receta&quot; para generar una nueva prescripción.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {prescriptions.map((rx) => (
                  <Card key={rx.id} className="p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-cyan-600 uppercase">Receta Médica</span>
                        <p className="text-xs text-zinc-400 mt-0.5">Fecha: {formatDate(new Date(rx.date))}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setViewingPrescription(rx)}
                        title="Ver / Imprimir Receta"
                      >
                        <Printer className="h-3.5 w-3.5 mr-1" />
                        Imprimir
                      </Button>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Dr(a). {rx.professional.firstName} {rx.professional.lastName}
                      </p>
                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1">
                        {rx.items.map((it) => (
                          <p key={it.id} className="text-zinc-600 dark:text-zinc-300">
                            • <span className="font-medium">{it.medicationName}</span> ({it.dose || "1"} cada {it.frequency || "8h"} por {it.duration || "5d"})
                          </p>
                        ))}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ÓRDENES Y CONSENTIMIENTOS */}
        {activeTab === "documentos" && (
          <div className="space-y-6">
            {/* Órdenes Clínicas */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Órdenes Clínicas e Interconsultas</h3>
                  <p className="text-xs text-zinc-500">Radiografías, exámenes y certificados</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setModalMode("order")}>
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Nueva Orden
                </Button>
              </div>

              {clinicalOrders.length === 0 ? (
                <Card className="p-6 text-center text-zinc-400 text-xs">Sin órdenes clínicas registradas.</Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {clinicalOrders.map((ord) => (
                    <Card key={ord.id} className="p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{ord.title}</span>
                        <Badge tone="slate">{ord.type}</Badge>
                      </div>
                      <p className="text-xs text-zinc-500">{formatDate(new Date(ord.date))} — Dr(a). {ord.professional.firstName} {ord.professional.lastName}</p>
                      {ord.content && <p className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line">{ord.content}</p>}
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Consentimientos Informados */}
            <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Consentimientos Informados</h3>
                  <p className="text-xs text-zinc-500">Aceptación de procedimientos clínicos</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setModalMode("consent")}>
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Registrar Consentimiento
                </Button>
              </div>

              {informedConsents.length === 0 ? (
                <Card className="p-6 text-center text-zinc-400 text-xs">Sin consentimientos registrados.</Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {informedConsents.map((c) => (
                    <Card key={c.id} className="p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{c.procedureName}</span>
                        <Badge tone={c.status === "SIGNED" ? "green" : "amber"}>
                          {c.status === "SIGNED" ? "Firmado" : "Pendiente"}
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">Fecha: {formatDate(new Date(c.date))} — Dr(a). {c.professional.firstName} {c.professional.lastName}</p>
                      {c.observations && <p className="text-xs text-zinc-600 dark:text-zinc-400">{c.observations}</p>}
                      {c.status === "PENDING" && (
                        <div className="pt-2">
                          <Button size="sm" variant="primary" onClick={() => handleSignConsent(c.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Marcar como Firmado
                          </Button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PAGOS Y FINANZAS */}
        {activeTab === "pagos" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Estado de Cuenta y Pagos</h3>
                <p className="text-xs text-zinc-500">Historial de cargos, abonos y recibos emitidos</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => setModalMode("payment")}>
                <DollarSign className="h-4 w-4 mr-1.5" />
                Registrar Pago
              </Button>
            </div>

            {/* Resumen de Cargos y Saldos */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Cargos */}
              <Card className="p-5">
                <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mb-3">Cargos y Tratamientos</h4>
                {charges.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-4 text-center">No hay cargos pendientes ni registrados.</p>
                ) : (
                  <div className="space-y-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {charges.map((ch) => (
                      <div key={ch.id} className="pt-2 text-xs flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100">{ch.description}</p>
                          <p className="text-zinc-400">{formatDate(new Date(ch.createdAt))}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-zinc-900 dark:text-zinc-100">{formatMoney(Number(ch.total))}</p>
                          <Badge tone={ch.status === "PAID" ? "green" : "amber"}>
                            {ch.status === "PAID" ? "Pagado" : `Saldo: ${formatMoney(Number(ch.balance))}`}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Pagos Recibidos */}
              <Card className="p-5">
                <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mb-3">Recibos y Pagos Realizados</h4>
                {payments.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-4 text-center">No se han registrado pagos para este paciente.</p>
                ) : (
                  <div className="space-y-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {payments.map((pay) => (
                      <div key={pay.id} className="pt-2 text-xs flex justify-between items-center">
                        <div>
                          <p className="font-mono font-bold text-cyan-700 dark:text-cyan-400">
                            REC-{pay.receiptNumber.toString().padStart(6, "0")}
                          </p>
                          <p className="text-zinc-400">{formatDate(new Date(pay.date))} • {pay.method.name}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                            {formatMoney(Number(pay.amount))}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewingReceipt(pay)}
                            title="Imprimir Comprobante"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Modales */}
      {modalMode === "prescription" && (
        <PrescriptionModal
          patientId={p.id}
          patientName={fullName}
          professionals={professionals}
          onClose={() => setModalMode(null)}
          onSuccess={() => {
            setModalMode(null);
            refreshData();
          }}
        />
      )}

      {modalMode === "order" && (
        <ClinicalOrderModal
          patientId={p.id}
          patientName={fullName}
          professionals={professionals}
          onClose={() => setModalMode(null)}
          onSuccess={() => {
            setModalMode(null);
            refreshData();
          }}
        />
      )}

      {modalMode === "consent" && (
        <ConsentModal
          patientId={p.id}
          patientName={fullName}
          professionals={professionals}
          onClose={() => setModalMode(null)}
          onSuccess={() => {
            setModalMode(null);
            refreshData();
          }}
        />
      )}

      {modalMode === "payment" && (
        <PaymentModal
          patients={[{ id: p.id, firstName: p.firstName, lastName: p.lastName, historyNumber: p.historyNumber }]}
          methods={paymentMethods}
          preselectedPatientId={p.id}
          onClose={() => setModalMode(null)}
          onSuccess={(newPay) => {
            setModalMode(null);
            refreshData();
            setViewingReceipt(newPay as unknown as PaymentInfo);
          }}
        />
      )}

      {viewingPrescription && (
        <PrescriptionViewModal
          prescription={viewingPrescription}
          onClose={() => setViewingPrescription(null)}
        />
      )}

      {viewingReceipt && (
        <ReceiptModal
          payment={viewingReceipt}
          onClose={() => setViewingReceipt(null)}
        />
      )}
    </div>
  );
}
