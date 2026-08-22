import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PatientsListClient } from "@/components/patients/patients-list-client";

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export async function PatientsList({ searchParams }: Props) {
  const user = await requirePermission("patients", "view");
  const params = await searchParams;
  const search = params.q ?? "";
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const pageSize = 15;

  const where: Record<string, unknown> = { clinicId: user.clinicId, deletedAt: null };

  if (search) {
    const s = search.trim();
    where.OR = [
      { firstName: { contains: s, mode: "insensitive" } },
      { lastName: { contains: s, mode: "insensitive" } },
      { historyNumber: { contains: s, mode: "insensitive" } },
      { documentNumber: { contains: s, mode: "insensitive" } },
      { phone: { contains: s, mode: "insensitive" } },
      { email: { contains: s, mode: "insensitive" } },
    ];
  }

  const [rawPatients, total] = await Promise.all([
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
        _count: { select: { appointments: true, consultations: true, treatmentPlans: true } },
      },
    }),
    prisma.patient.count({ where }),
  ]);

  const patients = rawPatients.map((p) => ({
    id: p.id,
    historyNumber: p.historyNumber,
    firstName: p.firstName,
    lastName: p.lastName,
    sex: p.sex,
    documentNumber: p.documentNumber,
    phone: p.phone,
    email: p.email,
    active: p.active,
    createdAt: p.createdAt.toISOString(),
    allergies: p.allergies,
    appointments: p.appointments.map((a) => ({
      id: a.id,
      startAt: a.startAt.toISOString(),
      status: a.status,
    })),
    _count: p._count,
  }));

  return (
    <PatientsListClient
      initialData={{
        patients,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      }}
      initialSearch={search}
    />
  );
}
