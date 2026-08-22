import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PatientProfileClient } from "@/components/patients/patient-profile-client";

interface Props {
  patientId: string;
}

export async function PatientProfile({ patientId }: Props) {
  const user = await requirePermission("patients", "view");

  const [
    p,
    appointments,
    consultations,
    diagnoses,
    treatmentPlans,
    evolutions,
    payments,
    prescriptions,
    clinicalOrders,
    informedConsents,
    charges,
    professionals,
    paymentMethods,
  ] = await Promise.all([
    prisma.patient.findFirst({
      where: { id: patientId, clinicId: user.clinicId },
      include: {
        guardians: true,
        medicalHistory: {
          include: { condition: true },
          where: { active: true },
        },
        allergies: { where: { active: true } },
        medications: { where: { active: true } },
        habits: true,
        odontologicalHistory: true,
        preferredProfessional: { select: { id: true, firstName: true, lastName: true } },
        _count: {
          select: {
            appointments: true,
            consultations: true,
            treatmentPlans: true,
            diagnoses: true,
            documents: true,
          },
        },
      },
    }),
    prisma.appointment.findMany({
      where: { patientId },
      orderBy: { startAt: "desc" },
      take: 50,
      select: { id: true, startAt: true, status: true, reason: true },
    }),
    prisma.consultation.findMany({
      where: { patientId },
      orderBy: { date: "desc" },
      take: 50,
      select: { id: true, date: true, reason: true },
    }),
    prisma.patientDiagnosis.findMany({
      where: { patientId },
      orderBy: { date: "desc" },
      take: 50,
      select: { id: true, date: true, customName: true, diagnosis: { select: { name: true } } },
    }),
    prisma.treatmentPlan.findMany({
      where: { patientId },
      orderBy: { date: "desc" },
      take: 50,
      select: { id: true, date: true, name: true, status: true },
    }),
    prisma.clinicalEvolution.findMany({
      where: { patientId },
      orderBy: { date: "desc" },
      take: 50,
      select: { id: true, date: true, status: true, diagnosisText: true },
    }),
    prisma.payment.findMany({
      where: { patientId },
      include: {
        method: true,
        receivedBy: { select: { fullName: true } },
        patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true, documentNumber: true } },
      },
      orderBy: { date: "desc" },
      take: 50,
    }),
    prisma.prescription.findMany({
      where: { patientId },
      include: {
        professional: { select: { id: true, firstName: true, lastName: true, registrationNumber: true } },
        patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true, documentNumber: true } },
        items: true,
      },
      orderBy: { date: "desc" },
      take: 50,
    }),
    prisma.clinicalOrder.findMany({
      where: { patientId },
      include: {
        professional: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { date: "desc" },
      take: 50,
    }),
    prisma.informedConsent.findMany({
      where: { patientId },
      include: {
        professional: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { date: "desc" },
      take: 50,
    }),
    prisma.charge.findMany({
      where: { patientId },
      include: {
        treatmentPlan: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.professional.findMany({
      where: { clinicId: user.clinicId, active: true },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
    prisma.paymentMethod.findMany({
      where: { clinicId: user.clinicId, active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!p) return null;

  const patient = {
    id: p.id,
    historyNumber: p.historyNumber,
    firstName: p.firstName,
    lastName: p.lastName,
    documentType: p.documentType,
    documentNumber: p.documentNumber,
    birthDate: p.birthDate?.toISOString() ?? null,
    sex: p.sex,
    phone: p.phone,
    email: p.email,
    address: p.address,
    occupation: p.occupation,
    emergencyContactName: p.emergencyContactName,
    emergencyContactPhone: p.emergencyContactPhone,
    insurer: p.insurer,
    policyNumber: p.policyNumber,
    generalObservations: p.generalObservations,
    active: p.active,
    createdAt: p.createdAt.toISOString(),
    allergies: p.allergies,
    medications: p.medications.map((m) => ({
      id: m.id,
      name: m.name,
      dose: m.dose,
      frequency: m.frequency,
      reason: m.reason,
      active: m.active,
    })),
    medicalHistory: p.medicalHistory.map((h) => ({
      id: h.id,
      condition: { name: h.condition.name, category: h.condition.category },
      details: h.details,
      sinceDate: h.sinceDate?.toISOString() ?? null,
    })),
    habits: p.habits,
    odontologicalHistory: p.odontologicalHistory,
    preferredProfessional: p.preferredProfessional,
    _count: p._count,
  };

  const timelineEvents: Array<{
    id: string;
    date: string;
    type: string;
    label: string;
    detail: string;
    status?: string;
  }> = [];

  for (const a of appointments) {
    timelineEvents.push({ id: `apt-${a.id}`, date: a.startAt.toISOString(), type: "appointment", label: "Cita", detail: a.reason ?? "Consulta programada", status: a.status });
  }
  for (const c of consultations) {
    timelineEvents.push({ id: `con-${c.id}`, date: c.date.toISOString(), type: "consultation", label: "Consulta", detail: c.reason ?? "" });
  }
  for (const d of diagnoses) {
    timelineEvents.push({ id: `dia-${d.id}`, date: d.date.toISOString(), type: "diagnosis", label: "Diagnóstico", detail: d.customName ?? d.diagnosis?.name ?? "" });
  }
  for (const t of treatmentPlans) {
    timelineEvents.push({ id: `tre-${t.id}`, date: t.date.toISOString(), type: "treatment", label: "Plan de tratamiento", detail: t.name, status: t.status });
  }
  for (const e of evolutions) {
    timelineEvents.push({ id: `evo-${e.id}`, date: e.date.toISOString(), type: "evolution", label: "Evolución", detail: e.diagnosisText ?? "", status: e.status });
  }
  for (const pay of payments) {
    timelineEvents.push({ id: `pay-${pay.id}`, date: pay.date.toISOString(), type: "payment", label: "Pago", detail: `Recibo #${pay.receiptNumber}`, status: `$${Number(pay.amount).toFixed(2)}` });
  }
  for (const pr of prescriptions) {
    timelineEvents.push({ id: `rx-${pr.id}`, date: pr.date.toISOString(), type: "prescription", label: "Receta", detail: pr.recommendations ?? "Receta médica emitida" });
  }

  timelineEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Serialize Decimal fields to plain numbers for client component
  const serializedCharges = JSON.parse(JSON.stringify(charges));
  const serializedPayments = JSON.parse(JSON.stringify(payments));
  const serializedPrescriptions = JSON.parse(JSON.stringify(prescriptions));

  return (
    <PatientProfileClient
      patient={patient}
      timeline={timelineEvents}
      prescriptions={serializedPrescriptions}
      clinicalOrders={clinicalOrders}
      informedConsents={informedConsents}
      charges={serializedCharges}
      payments={serializedPayments}
      professionals={professionals}
      paymentMethods={paymentMethods}
    />
  );
}
