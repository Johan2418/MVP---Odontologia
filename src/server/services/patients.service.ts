import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import type { PatientInput } from "@/server/validations/patient.schema";

/** Genera el siguiente número de historia clínica para la clínica */
async function nextHistoryNumber(clinicId: string): Promise<string> {
  const patients = await prisma.patient.findMany({
    where: { clinicId },
    select: { historyNumber: true },
  });

  let max = 0;
  for (const { historyNumber } of patients) {
    const match = historyNumber.match(/(\d+)\s*$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) max = Math.max(max, n);
    }
  }

  return `H-${String(max + 1).padStart(6, "0")}`;
}

export interface PatientFilters {
  search?: string;
  active?: boolean;
  page?: number;
  pageSize?: number;
}

export type PatientListItem = Awaited<ReturnType<typeof prisma.patient.findMany>>[number];

export interface PaginatedPatients {
  patients: PatientListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function listPatients(
  clinicId: string,
  filters: PatientFilters = {},
): Promise<PaginatedPatients> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));

  const where: Record<string, unknown> = { clinicId };

  if (filters.active !== undefined) {
    where.active = filters.active;
    if (filters.active) where.deletedAt = null;
  }

  if (filters.search) {
    const s = filters.search.trim();
    where.OR = [
      { firstName: { contains: s, mode: "insensitive" } },
      { lastName: { contains: s, mode: "insensitive" } },
      { historyNumber: { contains: s, mode: "insensitive" } },
      { documentNumber: { contains: s, mode: "insensitive" } },
      { phone: { contains: s, mode: "insensitive" } },
      { email: { contains: s, mode: "insensitive" } },
    ];
  }

  const [patients, total] = await Promise.all([
    prisma.patient.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        allergies: { where: { active: true }, select: { id: true, allergen: true, severity: true } },
        appointments: {
          where: { status: { notIn: ["CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED"] } },
          orderBy: { startAt: "desc" },
          take: 1,
          select: { id: true, startAt: true, status: true },
        },
        _count: {
          select: {
            appointments: true,
            consultations: true,
            treatmentPlans: true,
          },
        },
      },
    }),
    prisma.patient.count({ where }),
  ]);

  return {
    patients,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getPatient(clinicId: string, patientId: string) {
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, clinicId },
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
  });

  if (!patient) {
    throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });
  }

  return patient;
}

export async function createPatient(
  clinicId: string,
  input: PatientInput,
  ctx: AuditContext,
): Promise<{ id: string; historyNumber: string }> {
  // Verificar duplicado por documento
  if (input.documentNumber) {
    const existing = await prisma.patient.findFirst({
      where: {
        clinicId,
        documentNumber: input.documentNumber,
        deletedAt: null,
      },
    });
    if (existing) {
      throw new AppError("Ya existe un paciente con ese número de documento", {
        code: "DUPLICATE",
        status: 409,
      });
    }
  }

  const historyNumber = await nextHistoryNumber(clinicId);

  const patient = await prisma.patient.create({
    data: {
      clinicId,
      historyNumber,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      documentType: input.documentType ?? null,
      documentNumber: input.documentNumber?.trim() ?? null,
      birthDate: input.birthDate ?? null,
      sex: input.sex ?? null,
      phone: input.phone?.trim() ?? null,
      altPhone: input.altPhone?.trim() ?? null,
      email: input.email?.trim().toLowerCase() ?? null,
      address: input.address?.trim() ?? null,
      city: input.city?.trim() ?? null,
      occupation: input.occupation?.trim() ?? null,
      maritalStatus: input.maritalStatus?.trim() ?? null,
      emergencyContactName: input.emergencyContactName?.trim() ?? null,
      emergencyContactPhone: input.emergencyContactPhone?.trim() ?? null,
      insurer: input.insurer?.trim() ?? null,
      policyNumber: input.policyNumber?.trim() ?? null,
      referralSource: input.referralSource?.trim() ?? null,
      generalObservations: input.generalObservations?.trim() ?? null,
      createdById: ctx.userId,
    },
  });

  await audit(ctx, {
    action: "patient.create",
    entity: "Patient",
    entityId: patient.id,
    after: {
      historyNumber,
      firstName: patient.firstName,
      lastName: patient.lastName,
      documentNumber: patient.documentNumber,
    },
  });

  return { id: patient.id, historyNumber };
}

export async function updatePatient(
  clinicId: string,
  patientId: string,
  input: PatientInput,
  ctx: AuditContext,
): Promise<{ id: string }> {
  const existing = await prisma.patient.findFirst({
    where: { id: patientId, clinicId, deletedAt: null },
  });
  if (!existing) {
    throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });
  }

  // Verificar duplicado si cambió el documento
  if (input.documentNumber && input.documentNumber !== existing.documentNumber) {
    const duplicate = await prisma.patient.findFirst({
      where: {
        clinicId,
        documentNumber: input.documentNumber,
        id: { not: patientId },
        deletedAt: null,
      },
    });
    if (duplicate) {
      throw new AppError("Ya existe un paciente con ese número de documento", {
        code: "DUPLICATE",
        status: 409,
      });
    }
  }

  const patient = await prisma.patient.update({
    where: { id: patientId },
    data: {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      documentType: input.documentType ?? null,
      documentNumber: input.documentNumber?.trim() ?? null,
      birthDate: input.birthDate ?? null,
      sex: input.sex ?? null,
      phone: input.phone?.trim() ?? null,
      altPhone: input.altPhone?.trim() ?? null,
      email: input.email?.trim().toLowerCase() ?? null,
      address: input.address?.trim() ?? null,
      city: input.city?.trim() ?? null,
      occupation: input.occupation?.trim() ?? null,
      maritalStatus: input.maritalStatus?.trim() ?? null,
      emergencyContactName: input.emergencyContactName?.trim() ?? null,
      emergencyContactPhone: input.emergencyContactPhone?.trim() ?? null,
      insurer: input.insurer?.trim() ?? null,
      policyNumber: input.policyNumber?.trim() ?? null,
      referralSource: input.referralSource?.trim() ?? null,
      generalObservations: input.generalObservations?.trim() ?? null,
    },
  });

  await audit(ctx, {
    action: "patient.update",
    entity: "Patient",
    entityId: patientId,
    before: { firstName: existing.firstName, lastName: existing.lastName },
    after: { firstName: patient.firstName, lastName: patient.lastName },
  });

  return { id: patient.id };
}

export async function softDeletePatient(
  clinicId: string,
  patientId: string,
  ctx: AuditContext,
): Promise<void> {
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, clinicId, deletedAt: null },
  });
  if (!patient) {
    throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });
  }

  // Verificar si tiene citas futuras
  const futureAppointments = await prisma.appointment.count({
    where: {
      patientId,
      startAt: { gte: new Date() },
      status: { notIn: ["CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED", "COMPLETED"] },
    },
  });

  if (futureAppointments > 0) {
    throw new AppError("El paciente tiene citas futuras programadas. Cancele o reprograme las citas antes de eliminar.", {
      code: "HAS_FUTURE_APPOINTMENTS",
      status: 409,
    });
  }

  await prisma.patient.update({
    where: { id: patientId },
    data: { deletedAt: new Date(), active: false },
  });

  await audit(ctx, {
    action: "patient.delete",
    entity: "Patient",
    entityId: patientId,
    after: { deleted: true },
  });
}

// ─── Antecedentes, alergias, medicamentos ────────────────────────────────────

export async function addAllergy(
  clinicId: string,
  patientId: string,
  data: { allergen: string; reaction?: string; severity?: string; observations?: string },
  ctx: AuditContext,
) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  const allergy = await prisma.patientAllergy.create({
    data: {
      patientId,
      allergen: data.allergen.trim(),
      reaction: data.reaction?.trim() ?? null,
      severity: (data.severity as "MILD" | "MODERATE" | "SEVERE") ?? "MODERATE",
      observations: data.observations?.trim() ?? null,
      createdById: ctx.userId,
    },
  });

  await audit(ctx, {
    action: "patient.allergy.add",
    entity: "PatientAllergy",
    entityId: allergy.id,
    after: { patientId, allergen: data.allergen },
  });

  return { id: allergy.id };
}

export async function removeAllergy(
  clinicId: string,
  allergyId: string,
  ctx: AuditContext,
) {
  const allergy = await prisma.patientAllergy.findUnique({ where: { id: allergyId }, include: { patient: true } });
  if (!allergy || allergy.patient.clinicId !== clinicId) {
    throw new AppError("Alergia no encontrada", { code: "NOT_FOUND", status: 404 });
  }

  await prisma.patientAllergy.update({
    where: { id: allergyId },
    data: { active: false },
  });

  await audit(ctx, {
    action: "patient.allergy.remove",
    entity: "PatientAllergy",
    entityId: allergyId,
    after: { active: false },
  });
}

export async function addMedication(
  clinicId: string,
  patientId: string,
  data: { name: string; dose?: string; frequency?: string; reason?: string; sinceDate?: Date; observations?: string },
  ctx: AuditContext,
) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  const medication = await prisma.patientMedication.create({
    data: {
      patientId,
      name: data.name.trim(),
      dose: data.dose?.trim() ?? null,
      frequency: data.frequency?.trim() ?? null,
      reason: data.reason?.trim() ?? null,
      sinceDate: data.sinceDate ?? null,
      observations: data.observations?.trim() ?? null,
      createdById: ctx.userId,
    },
  });

  await audit(ctx, {
    action: "patient.medication.add",
    entity: "PatientMedication",
    entityId: medication.id,
    after: { patientId, name: data.name },
  });

  return { id: medication.id };
}

export async function removeMedication(
  clinicId: string,
  medicationId: string,
  ctx: AuditContext,
) {
  const med = await prisma.patientMedication.findUnique({ where: { id: medicationId }, include: { patient: true } });
  if (!med || med.patient.clinicId !== clinicId) {
    throw new AppError("Medicamento no encontrado", { code: "NOT_FOUND", status: 404 });
  }

  await prisma.patientMedication.update({
    where: { id: medicationId },
    data: { active: false },
  });

  await audit(ctx, {
    action: "patient.medication.remove",
    entity: "PatientMedication",
    entityId: medicationId,
    after: { active: false },
  });
}

export async function updateMedicalHistory(
  clinicId: string,
  patientId: string,
  conditions: Array<{ conditionId: string; details?: string; sinceDate?: Date; active?: boolean }>,
  ctx: AuditContext,
) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.$transaction(async (tx) => {
    // Eliminar registros existentes
    await tx.patientMedicalHistory.deleteMany({ where: { patientId } });

    // Crear nuevos
    for (const c of conditions) {
      await tx.patientMedicalHistory.create({
        data: {
          patientId,
          conditionId: c.conditionId,
          details: c.details?.trim() ?? null,
          sinceDate: c.sinceDate ?? null,
          active: c.active ?? true,
          createdById: ctx.userId,
        },
      });
    }
  });

  await audit(ctx, {
    action: "patient.medical_history.update",
    entity: "Patient",
    entityId: patientId,
    after: { conditionsCount: conditions.length },
  });
}

export async function updateHabits(
  clinicId: string,
  patientId: string,
  habits: Array<{ habitType: string; value?: string; observations?: string }>,
  ctx: AuditContext,
) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.$transaction(async (tx) => {
    await tx.patientHabit.deleteMany({ where: { patientId } });
    for (const h of habits) {
      await tx.patientHabit.create({
        data: {
          patientId,
          habitType: h.habitType as "TOBACCO" | "ALCOHOL" | "BRUXISM" | "ORAL_HYGIENE" | "OTHER",
          value: h.value?.trim() ?? null,
          observations: h.observations?.trim() ?? null,
        },
      });
    }
  });

  await audit(ctx, {
    action: "patient.habits.update",
    entity: "Patient",
    entityId: patientId,
    after: { habitsCount: habits.length },
  });
}

export async function updateOdontologicalHistory(
  clinicId: string,
  patientId: string,
  data: {
    previousTreatments?: string;
    extractions?: string;
    orthodontics?: string;
    implants?: string;
    endodontics?: string;
    prosthetics?: string;
    surgeries?: string;
    negativeExperiences?: string;
    notes?: string;
  },
  ctx: AuditContext,
) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.patientOdontologicalHistory.upsert({
    where: { patientId },
    update: {
      previousTreatments: data.previousTreatments?.trim() ?? null,
      extractions: data.extractions?.trim() ?? null,
      orthodontics: data.orthodontics?.trim() ?? null,
      implants: data.implants?.trim() ?? null,
      endodontics: data.endodontics?.trim() ?? null,
      prosthetics: data.prosthetics?.trim() ?? null,
      surgeries: data.surgeries?.trim() ?? null,
      negativeExperiences: data.negativeExperiences?.trim() ?? null,
      notes: data.notes?.trim() ?? null,
      updatedById: ctx.userId,
    },
    create: {
      patientId,
      previousTreatments: data.previousTreatments?.trim() ?? null,
      extractions: data.extractions?.trim() ?? null,
      orthodontics: data.orthodontics?.trim() ?? null,
      implants: data.implants?.trim() ?? null,
      endodontics: data.endodontics?.trim() ?? null,
      prosthetics: data.prosthetics?.trim() ?? null,
      surgeries: data.surgeries?.trim() ?? null,
      negativeExperiences: data.negativeExperiences?.trim() ?? null,
      notes: data.notes?.trim() ?? null,
      updatedById: ctx.userId,
    },
  });

  await audit(ctx, {
    action: "patient.odontological_history.update",
    entity: "Patient",
    entityId: patientId,
  });
}

// ─── Timeline del paciente ───────────────────────────────────────────────────

export async function getPatientTimeline(clinicId: string, patientId: string) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  const [appointments, consultations, diagnoses, treatmentPlans, evolutions, payments, prescriptions] =
    await Promise.all([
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
        orderBy: { date: "desc" },
        take: 50,
        select: { id: true, date: true, amount: true, receiptNumber: true },
      }),
      prisma.prescription.findMany({
        where: { patientId },
        orderBy: { date: "desc" },
        take: 50,
        select: { id: true, date: true, recommendations: true },
      }),
    ]);

  // Unificar en timeline
  const events: Array<{
    id: string;
    date: Date;
    type: string;
    label: string;
    detail: string;
    status?: string;
  }> = [];

  for (const a of appointments) {
    events.push({
      id: `apt-${a.id}`,
      date: a.startAt,
      type: "appointment",
      label: "Cita",
      detail: a.reason ?? "Consulta programada",
      status: a.status,
    });
  }
  for (const c of consultations) {
    events.push({
      id: `con-${c.id}`,
      date: c.date,
      type: "consultation",
      label: "Consulta",
      detail: c.reason ?? "",
    });
  }
  for (const d of diagnoses) {
    events.push({
      id: `dia-${d.id}`,
      date: d.date,
      type: "diagnosis",
      label: "Diagnóstico",
      detail: d.customName ?? d.diagnosis?.name ?? "",
    });
  }
  for (const t of treatmentPlans) {
    events.push({
      id: `tre-${t.id}`,
      date: t.date,
      type: "treatment",
      label: "Plan de tratamiento",
      detail: t.name,
      status: t.status,
    });
  }
  for (const e of evolutions) {
    events.push({
      id: `evo-${e.id}`,
      date: e.date,
      type: "evolution",
      label: "Evolución",
      detail: e.diagnosisText ?? "",
      status: e.status,
    });
  }
  for (const p of payments) {
    events.push({
      id: `pay-${p.id}`,
      date: p.date,
      type: "payment",
      label: "Pago",
      detail: `Recibo #${p.receiptNumber}`,
      status: p.amount.toString(),
    });
  }
  for (const pr of prescriptions) {
    events.push({
      id: `rx-${pr.id}`,
      date: pr.date,
      type: "prescription",
      label: "Receta",
      detail: pr.recommendations ?? "",
    });
  }

  events.sort((a, b) => b.date.getTime() - a.date.getTime());
  return events;
}
