import "server-only";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface CreateConsultationInput {
  patientId: string;
  appointmentId?: string;
  professionalId: string;
  reason?: string;
  date: string; // ISO date
  symptoms?: Array<{
    symptomId?: string;
    customName?: string;
    intensity?: string;
    duration?: string;
    location?: string;
    observations?: string;
  }>;
  painAssessment?: {
    scale: number;
    zone?: string;
    type?: string;
    duration?: string;
    triggers?: string;
    observations?: string;
  };
  vitalSigns?: {
    bloodPressureSystolic?: number;
    bloodPressureDiastolic?: number;
    heartRate?: number;
    temperature?: number;
    weight?: number;
    observations?: string;
  };
  diagnoses?: Array<{
    diagnosisId?: string;
    customName?: string;
    toothNumber?: number;
    description?: string;
    severity?: string;
    observations?: string;
  }>;
}

export interface ConsultationFilters {
  patientId?: string;
  professionalId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
}

// ─── CRUD ───────────────────────────────────────────────────────────────────

export async function listConsultations(clinicId: string, filters: ConsultationFilters = {}) {
  const where: Record<string, unknown> = { clinicId };

  if (filters.patientId) where.patientId = filters.patientId;
  if (filters.professionalId) where.professionalId = filters.professionalId;
  if (filters.dateFrom || filters.dateTo) {
    where.date = {};
    if (filters.dateFrom) (where.date as Record<string, unknown>).gte = filters.dateFrom;
    if (filters.dateTo) (where.date as Record<string, unknown>).lte = filters.dateTo;
  }

  return prisma.consultation.findMany({
    where,
    orderBy: { date: "desc" },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      professional: { select: { id: true, firstName: true, lastName: true } },
      symptoms: { include: { symptom: { select: { id: true, name: true } } } },
      painAssessment: true,
      vitalSigns: true,
      diagnoses: { include: { diagnosis: { select: { id: true, name: true, code: true } } } },
    },
  });
}

export async function getConsultation(clinicId: string, consultationId: string) {
  const c = await prisma.consultation.findFirst({
    where: { id: consultationId, clinicId },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true, phone: true, email: true } },
      professional: { select: { id: true, firstName: true, lastName: true } },
      symptoms: { include: { symptom: { select: { id: true, name: true } } } },
      painAssessment: true,
      vitalSigns: true,
      diagnoses: { include: { diagnosis: { select: { id: true, name: true, code: true } } } },
      odontogramEntries: {
        orderBy: { performedAt: "desc" },
        include: { condition: { select: { id: true, code: true, name: true, color: true } } },
      },
      evolutions: { orderBy: { date: "desc" } },
    },
  });

  if (!c) throw new AppError("Consulta no encontrada", { code: "NOT_FOUND", status: 404 });
  return c;
}

export async function createConsultation(clinicId: string, input: CreateConsultationInput, ctx: AuditContext) {
  const date = new Date(input.date);

  const patient = await prisma.patient.findFirst({ where: { id: input.patientId, clinicId } });
  if (!patient) throw new AppError("Paciente no encontrado", { code: "NOT_FOUND", status: 404 });

  const prof = await prisma.professional.findFirst({ where: { id: input.professionalId, clinicId } });
  if (!prof) throw new AppError("Profesional no encontrado", { code: "NOT_FOUND", status: 404 });

  const consultation = await prisma.$transaction(async (tx) => {
    const c = await tx.consultation.create({
      data: {
        clinicId,
        patientId: input.patientId,
        appointmentId: input.appointmentId || null,
        professionalId: input.professionalId,
        reason: input.reason?.trim() || null,
        date,
        createdById: ctx.userId,
      },
    });

    // Symptoms
    if (input.symptoms && input.symptoms.length > 0) {
      await tx.consultationSymptom.createMany({
        data: input.symptoms.map((s) => ({
          consultationId: c.id,
          symptomId: s.symptomId || null,
          customName: s.customName || null,
          intensity: s.intensity || null,
          duration: s.duration || null,
          location: s.location || null,
          observations: s.observations || null,
        })),
      });
    }

    // Pain assessment
    if (input.painAssessment) {
      await tx.painAssessment.create({
        data: {
          consultationId: c.id,
          scale: input.painAssessment.scale,
          zone: input.painAssessment.zone || null,
          type: input.painAssessment.type || null,
          duration: input.painAssessment.duration || null,
          triggers: input.painAssessment.triggers || null,
          observations: input.painAssessment.observations || null,
        },
      });
    }

    // Vital signs
    if (input.vitalSigns) {
      const vs = input.vitalSigns;
      const hasData = vs.bloodPressureSystolic || vs.heartRate || vs.temperature || vs.weight;
      if (hasData) {
        await tx.vitalSigns.create({
          data: {
            consultationId: c.id,
            bloodPressureSystolic: vs.bloodPressureSystolic || null,
            bloodPressureDiastolic: vs.bloodPressureDiastolic || null,
            heartRate: vs.heartRate || null,
            temperature: vs.temperature || null,
            weight: vs.weight || null,
            observations: vs.observations || null,
          },
        });
      }
    }

    // Diagnoses
    if (input.diagnoses && input.diagnoses.length > 0) {
      await tx.patientDiagnosis.createMany({
        data: input.diagnoses.map((d) => ({
          clinicId,
          patientId: input.patientId,
          consultationId: c.id,
          professionalId: input.professionalId,
          diagnosisId: d.diagnosisId || null,
          customName: d.customName || null,
          toothNumber: d.toothNumber || null,
          description: d.description || null,
          severity: d.severity || null,
          observations: d.observations || null,
          date,
        })),
      });
    }

    return c;
  });

  await audit(ctx, {
    action: "consultation.create",
    entity: "Consultation",
    entityId: consultation.id,
    after: { patientId: input.patientId, professionalId: input.professionalId, date: date.toISOString() },
  });

  return { id: consultation.id };
}

// ─── Clinical Evolution ─────────────────────────────────────────────────────

export interface CreateEvolutionInput {
  patientId: string;
  consultationId?: string;
  professionalId: string;
  date: string;
  reason?: string;
  currentSymptoms?: string;
  examinationPerformed?: string;
  diagnosisText?: string;
  proceduresPerformed?: string;
  anesthesiaUsed?: string;
  materialsUsed?: string;
  indications?: string;
  observations?: string;
  nextRecommendation?: string;
  suggestedNextAppointmentDate?: string;
}

export async function listEvolutions(clinicId: string, patientId: string) {
  return prisma.clinicalEvolution.findMany({
    where: { clinicId, patientId },
    orderBy: { date: "desc" },
    include: {
      professional: { select: { id: true, firstName: true, lastName: true } },
    },
  });
}

export async function getEvolution(clinicId: string, evolutionId: string) {
  const e = await prisma.clinicalEvolution.findFirst({
    where: { id: evolutionId, clinicId },
    include: {
      professional: { select: { id: true, firstName: true, lastName: true } },
      patient: { select: { id: true, firstName: true, lastName: true, historyNumber: true } },
      edits: { orderBy: { editedAt: "desc" } },
    },
  });
  if (!e) throw new AppError("Evolución no encontrada", { code: "NOT_FOUND", status: 404 });
  return e;
}

export async function createEvolution(clinicId: string, input: CreateEvolutionInput, ctx: AuditContext) {
  const e = await prisma.clinicalEvolution.create({
    data: {
      clinicId,
      patientId: input.patientId,
      consultationId: input.consultationId || null,
      professionalId: input.professionalId,
      date: new Date(input.date),
      reason: input.reason?.trim() || null,
      currentSymptoms: input.currentSymptoms?.trim() || null,
      examinationPerformed: input.examinationPerformed?.trim() || null,
      diagnosisText: input.diagnosisText?.trim() || null,
      proceduresPerformed: input.proceduresPerformed?.trim() || null,
      anesthesiaUsed: input.anesthesiaUsed?.trim() || null,
      materialsUsed: input.materialsUsed?.trim() || null,
      indications: input.indications?.trim() || null,
      observations: input.observations?.trim() || null,
      nextRecommendation: input.nextRecommendation?.trim() || null,
      suggestedNextAppointmentDate: input.suggestedNextAppointmentDate ? new Date(input.suggestedNextAppointmentDate) : null,
      createdById: ctx.userId,
    },
  });

  await audit(ctx, {
    action: "evolution.create",
    entity: "ClinicalEvolution",
    entityId: e.id,
    after: { patientId: input.patientId },
  });

  return { id: e.id };
}

export async function closeEvolution(clinicId: string, evolutionId: string, ctx: AuditContext) {
  const existing = await prisma.clinicalEvolution.findFirst({ where: { id: evolutionId, clinicId } });
  if (!existing) throw new AppError("Evolución no encontrada", { code: "NOT_FOUND", status: 404 });
  if (existing.status === "CLOSED") throw new AppError("La evolución ya está cerrada", { code: "ALREADY_CLOSED", status: 409 });

  await prisma.clinicalEvolution.update({
    where: { id: evolutionId },
    data: { status: "CLOSED" },
  });

  await audit(ctx, {
    action: "evolution.close",
    entity: "ClinicalEvolution",
    entityId: evolutionId,
    before: { status: "OPEN" },
    after: { status: "CLOSED" },
  });
}

// ─── Odontogram ─────────────────────────────────────────────────────────────

export interface OdontogramEntryInput {
  patientId: string;
  toothNumber: number;
  dentition: "PERMANENT" | "TEMPORARY";
  surface?: string;
  conditionId: string;
  entryType?: string;
  notes?: string;
  professionalId?: string;
  consultationId?: string;
}

export async function getOdontogram(clinicId: string, patientId: string) {
  return prisma.odontogramEntry.findMany({
    where: { clinicId, patientId },
    orderBy: { performedAt: "desc" },
    include: { condition: { select: { id: true, code: true, name: true, color: true } } },
  });
}

export async function getLatestOdontogram(clinicId: string, patientId: string) {
  // Get latest entry per tooth+surface combination
  const entries = await prisma.odontogramEntry.findMany({
    where: { clinicId, patientId },
    orderBy: { performedAt: "desc" },
    include: { condition: { select: { id: true, code: true, name: true, color: true } } },
  });

  // Deduplicate: keep latest per toothNumber+surface
  const latest = new Map<string, typeof entries[number]>();
  for (const entry of entries) {
    const key = `${entry.toothNumber}-${entry.surface ?? "FULL"}`;
    if (!latest.has(key)) {
      latest.set(key, entry);
    }
  }
  return Array.from(latest.values());
}

export async function addOdontogramEntry(clinicId: string, input: OdontogramEntryInput, ctx: AuditContext) {
  const entry = await prisma.odontogramEntry.create({
    data: {
      clinicId,
      patientId: input.patientId,
      toothNumber: input.toothNumber,
      dentition: input.dentition,
      surface: (input.surface as never) || null,
      conditionId: input.conditionId,
      entryType: (input.entryType as never) || "STATUS",
      notes: input.notes?.trim() || null,
      professionalId: input.professionalId || null,
      consultationId: input.consultationId || null,
      createdById: ctx.userId,
    },
  });

  await audit(ctx, {
    action: "odontogram.add",
    entity: "OdontogramEntry",
    entityId: entry.id,
    after: { toothNumber: input.toothNumber, conditionId: input.conditionId },
  });

  return { id: entry.id };
}

// ─── Catalogs for forms ─────────────────────────────────────────────────────

export async function getConsultationFormData(clinicId: string) {
  const [professionals, patients, symptoms, diagnoses, toothConditions] = await Promise.all([
    prisma.professional.findMany({
      where: { clinicId, active: true },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true },
    }),
    prisma.patient.findMany({
      where: { clinicId, active: true, deletedAt: null },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true, historyNumber: true },
    }),
    prisma.symptom.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.diagnosis.findMany({
      where: { clinicId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.toothCondition.findMany({
      where: { clinicId, active: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, color: true },
    }),
  ]);

  return { professionals, patients, symptoms, diagnoses, toothConditions };
}
