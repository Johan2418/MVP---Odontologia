/**
 * Datos de demostración para desarrollo.
 * Todos los pacientes, citas y montos son ficticios.
 * NUNCA utilizar personas reales.
 *
 * Ejecutar: npx prisma db seed
 */

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import {
  addDays,
  addMonths,
  startOfDay,
  subDays,
} from "date-fns";

import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = "Clinica123!";

async function main() {
  console.log("🌱 Limpiando datos existentes...");
  await clean();

  console.log("🏥 Creando clínica...");
  const clinic = await prisma.clinic.create({
    data: {
      name: "Clínica Dental Sonrisa",
      legalName: "Clínica Dental Sonrisa S.A.S.",
      taxId: "0999999999001",
      address: "Av. Principal 123, Centro",
      phone: "+593 4 000 0000",
      whatsapp: "+593 99 000 0000",
      email: "contacto@clinicasonrisa.ec",
      website: "www.clinicasonrisa.ec",
    },
  });

  await prisma.clinicSetting.createMany({
    data: [
      { clinicId: clinic.id, key: "schedule", value: { workDays: [1, 2, 3, 4, 5, 6], openTime: "08:00", closeTime: "17:00" } },
      { clinicId: clinic.id, key: "currency", value: { code: "USD", symbol: "$" } },
    ],
  });

  console.log("🔐 Creando permisos y roles...");
  await seedPermissionsAndRoles();

  console.log("👤 Creando usuarios y profesionales...");
  const { admin, receptionist, dentist1, dentist2 } = await seedUsers(clinic.id);

  console.log("📋 Creando catálogos base...");
  const catalogs = await seedCatalogs(clinic.id);

  console.log("🧑‍⚕️ Creando pacientes de demostración...");
  const patients = await seedPatients(clinic, dentist1, dentist2);

  console.log("📅 Creando citas...");
  await seedAppointments(clinic, patients, dentist1, dentist2, catalogs);

  console.log("🦷 Creando odontogramas...");
  await seedOdontograms(clinic, patients, dentist1);

  console.log("💊 Creando tratamientos, cargos y pagos...");
  await seedTreatmentsAndBilling(clinic, patients, dentist1, dentist2, admin, receptionist);

  console.log("📦 Creando inventario...");
  await seedInventory(clinic);

  console.log("🔔 Creando recordatorios...");
  await seedReminders(clinic, patients, dentist1);

  console.log(`\n✅ Seed completado.`);
  console.log(`   Clínica: ${clinic.name}`);
  console.log(`   Usuarios de demostración (contraseña: ${DEMO_PASSWORD}):`);
  console.log(`   - admin@clinica.test  (Administrador)`);
  console.log(`   - recepcion@clinica.test (Recepcionista)`);
  console.log(`   - odonto1@clinica.test (Odontólogo)`);
  console.log(`   - odonto2@clinica.test (Odontólogo)`);
}

async function clean() {
  const order = [
    "auditLog",
    "reminder",
    "inventoryMovement",
    "inventoryItem",
    "supplier",
    "productCategory",
    "cashRegister",
    "paymentAllocation",
    "payment",
    "paymentMethod",
    "charge",
    "budgetItem",
    "budget",
    "note",
    "informedConsent",
    "consentTemplate",
    "document",
    "documentCategory",
    "clinicalOrder",
    "prescriptionItem",
    "prescription",
    "clinicalEvolutionEdit",
    "clinicalEvolution",
    "treatmentItem",
    "treatmentPlan",
    "procedureCatalog",
    "odontogramEntry",
    "toothCondition",
    "patientDiagnosis",
    "diagnosis",
    "vitalSigns",
    "painAssessment",
    "consultationSymptom",
    "consultation",
    "symptom",
    "appointmentStatusHistory",
    "appointment",
    "appointmentType",
    "office",
    "scheduleException",
    "professionalSchedule",
    "professional",
    "specialty",
    "patientOdontologicalHistory",
    "patientHabit",
    "patientMedication",
    "patientAllergy",
    "patientMedicalHistory",
    "medicalCondition",
    "patientGuardian",
    "patient",
    "session",
    "passwordResetToken",
    "userRole",
    "rolePermission",
    "user",
    "role",
    "permission",
    "clinicSetting",
    "clinic",
  ];
  for (const model of order) {
    // @ts-expect-error delegados dinámicos del seed
    await prisma[model].deleteMany({});
  }
}

async function seedPermissionsAndRoles() {
  const modules = [
    "dashboard", "patients", "appointments", "clinical", "odontogram", "treatments",
    "prescriptions", "documents", "budgets", "billing", "cashier", "inventory",
    "suppliers", "professionals", "users", "roles", "reports", "settings", "audit", "reminders",
  ];
  const actions = ["view", "create", "update", "delete", "manage"];

  for (const mod of modules) {
    for (const action of actions) {
      await prisma.permission.create({
        data: { module: mod, action, description: `${action}.${mod}` },
      });
    }
  }

  const allPermissions = await prisma.permission.findMany();

  const admin = await prisma.role.create({
    data: {
      code: "ADMIN",
      name: "Administrador / Propietario",
      description: "Acceso completo al sistema",
      isSystem: true,
      permissions: { create: allPermissions.map((p) => ({ permissionId: p.id })) },
    },
  });

  const odontologist = await prisma.role.create({
    data: {
      code: "ODONTOLOGIST",
      name: "Odontólogo",
      description: "Atención clínica: historia, odontograma, tratamientos, recetas",
      isSystem: true,
      permissions: {
        create: [
          ["dashboard", "view"],
          ["patients", "view"],
          ["patients", "update"],
          ["appointments", "view"],
          ["appointments", "create"],
          ["appointments", "update"],
          ["clinical", "view"],
          ["clinical", "create"],
          ["clinical", "update"],
          ["odontogram", "view"],
          ["odontogram", "create"],
          ["odontogram", "update"],
          ["treatments", "view"],
          ["treatments", "create"],
          ["treatments", "update"],
          ["prescriptions", "view"],
          ["prescriptions", "create"],
          ["documents", "view"],
          ["documents", "create"],
          ["budgets", "view"],
          ["budgets", "create"],
          ["billing", "view"],
          ["reports", "view"],
          ["reminders", "view"],
          ["reminders", "create"],
        ].map(([module, action]) => ({
          permissionId: allPermissions.find((p) => p.module === module && p.action === action)!.id,
        })),
      },
    },
  });

  const receptionist = await prisma.role.create({
    data: {
      code: "RECEPTIONIST",
      name: "Recepcionista / Secretaria",
      description: "Pacientes, citas, cobros y presupuestos",
      isSystem: true,
      permissions: {
        create: [
          ["dashboard", "view"],
          ["patients", "view"],
          ["patients", "create"],
          ["patients", "update"],
          ["appointments", "view"],
          ["appointments", "create"],
          ["appointments", "update"],
          ["clinical", "view"],
          ["budgets", "view"],
          ["budgets", "create"],
          ["billing", "view"],
          ["billing", "create"],
          ["cashier", "view"],
          ["cashier", "create"],
          ["inventory", "view"],
          ["reports", "view"],
          ["reminders", "view"],
          ["reminders", "create"],
          ["reminders", "update"],
        ].map(([module, action]) => ({
          permissionId: allPermissions.find((p) => p.module === module && p.action === action)!.id,
        })),
      },
    },
  });

  const assistant = await prisma.role.create({
    data: {
      code: "ASSISTANT",
      name: "Asistente",
      description: "Apoyo: agenda, pacientes, inventario y documentación",
      isSystem: true,
      permissions: {
        create: [
          ["dashboard", "view"],
          ["patients", "view"],
          ["appointments", "view"],
          ["clinical", "view"],
          ["inventory", "view"],
          ["inventory", "update"],
          ["documents", "view"],
          ["documents", "create"],
        ].map(([module, action]) => ({
          permissionId: allPermissions.find((p) => p.module === module && p.action === action)!.id,
        })),
      },
    },
  });

  return { admin, odontologist, receptionist, assistant };
}

async function seedUsers(clinicId: string) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const admin = await prisma.user.create({
    data: {
      clinicId,
      email: "admin@clinica.test",
      passwordHash,
      fullName: "María Fernanda López",
      roles: { create: [{ roleId: (await prisma.role.findUnique({ where: { code: "ADMIN" } }))!.id }] },
    },
  });

  const receptionist = await prisma.user.create({
    data: {
      clinicId,
      email: "recepcion@clinica.test",
      passwordHash,
      fullName: "Ana Lucía Torres",
      roles: { create: [{ roleId: (await prisma.role.findUnique({ where: { code: "RECEPTIONIST" } }))!.id }] },
    },
  });

  const dentist1User = await prisma.user.create({
    data: {
      clinicId,
      email: "odonto1@clinica.test",
      passwordHash,
      fullName: "Dr. Carlos Mendoza",
      roles: { create: [{ roleId: (await prisma.role.findUnique({ where: { code: "ODONTOLOGIST" } }))!.id }] },
    },
  });

  const dentist2User = await prisma.user.create({
    data: {
      clinicId,
      email: "odonto2@clinica.test",
      passwordHash,
      fullName: "Dra. Valentina Ruiz",
      roles: { create: [{ roleId: (await prisma.role.findUnique({ where: { code: "ODONTOLOGIST" } }))!.id }] },
    },
  });

  const specialtyGeneral = await prisma.specialty.create({ data: { clinicId, name: "Odontología general" } });
  const specialtyOrtho = await prisma.specialty.create({ data: { clinicId, name: "Ortodoncia" } });

  const dentist1 = await prisma.professional.create({
    data: {
      clinicId,
      userId: dentist1User.id,
      firstName: "Carlos",
      lastName: "Mendoza",
      documentId: "0911111111",
      phone: "+593 98 111 1111",
      email: "carlos.mendoza@clinica.test",
      specialtyId: specialtyGeneral.id,
      registrationNumber: "ODO-1001",
      color: "#0ea5e9",
      schedules: {
        create: [
          { dayOfWeek: 1, startTime: "08:00", endTime: "17:00" },
          { dayOfWeek: 2, startTime: "08:00", endTime: "17:00" },
          { dayOfWeek: 3, startTime: "08:00", endTime: "17:00" },
          { dayOfWeek: 4, startTime: "08:00", endTime: "17:00" },
          { dayOfWeek: 5, startTime: "08:00", endTime: "17:00" },
        ],
      },
    },
  });

  const dentist2 = await prisma.professional.create({
    data: {
      clinicId,
      userId: dentist2User.id,
      firstName: "Valentina",
      lastName: "Ruiz",
      documentId: "0922222222",
      phone: "+593 98 222 2222",
      email: "valentina.ruiz@clinica.test",
      specialtyId: specialtyOrtho.id,
      registrationNumber: "ODO-1002",
      color: "#8b5cf6",
      schedules: {
        create: [
          { dayOfWeek: 1, startTime: "09:00", endTime: "18:00" },
          { dayOfWeek: 2, startTime: "09:00", endTime: "18:00" },
          { dayOfWeek: 3, startTime: "09:00", endTime: "18:00" },
          { dayOfWeek: 4, startTime: "09:00", endTime: "18:00" },
          { dayOfWeek: 5, startTime: "09:00", endTime: "13:00" },
        ],
      },
    },
  });

  return { admin, receptionist, dentist1, dentist2 };
}

async function seedCatalogs(clinicId: string) {
  const appointmentTypes = await Promise.all(
    [
      { name: "Primera consulta", durationMinutes: 45, color: "#0ea5e9" },
      { name: "Control", durationMinutes: 30, color: "#22c55e" },
      { name: "Limpieza", durationMinutes: 45, color: "#14b8a6" },
      { name: "Ortodoncia", durationMinutes: 30, color: "#8b5cf6" },
      { name: "Restauración", durationMinutes: 60, color: "#f59e0b" },
      { name: "Endodoncia", durationMinutes: 60, color: "#ef4444" },
      { name: "Cirugía", durationMinutes: 90, color: "#f43f5e" },
      { name: "Emergencia", durationMinutes: 30, color: "#e11d48" },
      { name: "Evaluación", durationMinutes: 30, color: "#64748b" },
    ].map((t) => prisma.appointmentType.create({ data: { clinicId, ...t } })),
  );

  const paymentMethods = await Promise.all(
    ["Efectivo", "Tarjeta", "Transferencia", "Otro"].map((name) =>
      prisma.paymentMethod.create({ data: { clinicId, name } }),
    ),
  );

  const symptoms = await Promise.all(
    [
      "Dolor", "Sensibilidad", "Inflamación", "Sangrado", "Movilidad",
      "Dificultad para masticar", "Halitosis", "Dolor articular", "Traumatismo",
    ].map((name) => prisma.symptom.create({ data: { clinicId, name } })),
  );

  const diagnoses = await Promise.all(
    [
      { name: "Caries dental", code: "K02" },
      { name: "Gingivitis", code: "K05.0" },
      { name: "Periodontitis", code: "K05.3" },
      { name: "Pulpitis", code: "K04.0" },
      { name: "Necrosis pulpar", code: "K04.1" },
      { name: "Maloclusión", code: "K07.4" },
      { name: "Fractura dental", code: "S02.5" },
      { name: "Absceso periapical", code: "K04.7" },
    ].map((d) => prisma.diagnosis.create({ data: { clinicId, ...d } })),
  );

  const toothConditions = await Promise.all(
    [
      { code: "SAN", name: "Sano", color: "#94a3b8" },
      { code: "CAR", name: "Caries", color: "#ef4444" },
      { code: "OBT", name: "Obturación", color: "#22c55e" },
      { code: "COR", name: "Corona", color: "#0ea5e9" },
      { code: "AUS", name: "Ausente", color: "#e2e8f0" },
      { code: "EXT", name: "Extracción indicada", color: "#f97316" },
      { code: "IMP", name: "Implante", color: "#14b8a6" },
      { code: "ENDO", name: "Endodoncia", color: "#8b5cf6" },
      { code: "FRA", name: "Fractura", color: "#f43f5e" },
      { code: "PRO", name: "Prótesis", color: "#6366f1" },
      { code: "SEL", name: "Sellante", color: "#a3e635" },
      { code: "MOV", name: "Movilidad", color: "#facc15" },
      { code: "PEN", name: "Tratamiento pendiente", color: "#f59e0b" },
    ].map((c) => prisma.toothCondition.create({ data: { clinicId, ...c } })),
  );

  const procedures = await Promise.all(
    [
      { code: "EVAL", name: "Evaluación clínica", category: "Diagnóstico", price: 20 },
      { code: "PROF", name: "Profilaxis (limpieza)", category: "Preventiva", price: 40 },
      { code: "RES1", name: "Restauración resina (1 superficie)", category: "Restauradora", price: 60 },
      { code: "RES2", name: "Restauración resina (2 superficies)", category: "Restauradora", price: 80 },
      { code: "EXT1", name: "Extracción simple", category: "Cirugía", price: 50 },
      { code: "ENDO1", name: "Endodoncia unirradicular", category: "Endodoncia", price: 150 },
      { code: "ENDO2", name: "Endodoncia molar", category: "Endodoncia", price: 250 },
      { code: "BLANQ", name: "Blanqueamiento dental", category: "Estética", price: 180 },
      { code: "ORT1", name: "Colocación brackets (arcada)", category: "Ortodoncia", price: 600 },
      { code: "ORTM", name: "Control mensual ortodoncia", category: "Ortodoncia", price: 40 },
      { code: "IMPL1", name: "Implante dental", category: "Implantes", price: 900 },
      { code: "COR1", name: "Corona de porcelana", category: "Prótesis", price: 350 },
      { code: "PRT1", name: "Prótesis parcial removible", category: "Prótesis", price: 500 },
    ].map((p) =>
      prisma.procedureCatalog.create({
        data: { clinicId, ...p, estimatedDurationMinutes: p.name.includes("Control") ? 30 : 60 },
      }),
    ),
  );

  const documentCategories = await Promise.all(
    ["Radiografías", "Fotografías", "Consentimientos", "Resultados", "Recetas", "Otros"].map((name) =>
      prisma.documentCategory.create({ data: { clinicId, name } }),
    ),
  );

  const productCategories = await Promise.all(
    ["Anestésicos", "Restauradores", "Higiene", "Instrumental", "Bioseguridad", "Ortodoncia"].map((name) =>
      prisma.productCategory.create({ data: { clinicId, name } }),
    ),
  );

  const medicalConditions = await Promise.all(
    [
      { code: "HTA", name: "Hipertensión arterial", category: "CARDIOVASCULAR" },
      { code: "DIA", name: "Diabetes", category: "SISTEMICA" },
      { code: "CARD", name: "Enfermedad cardiovascular", category: "CARDIOVASCULAR" },
      { code: "RESP", name: "Enfermedad respiratoria", category: "RESPIRATORIA" },
      { code: "REN", name: "Enfermedad renal", category: "RENAL" },
      { code: "HEP", name: "Enfermedad hepática", category: "HEPATICA" },
      { code: "COAG", name: "Problemas de coagulación", category: "COAGULACION" },
      { code: "EPI", name: "Epilepsia", category: "NEUROLOGICA" },
      { code: "OST", name: "Osteoporosis", category: "SISTEMICA" },
      { code: "EMB", name: "Embarazo", category: "OTRA" },
    ].map((c) => prisma.medicalCondition.create({ data: c })),
  );

  return {
    appointmentTypes,
    paymentMethods,
    symptoms,
    diagnoses,
    toothConditions,
    procedures,
    documentCategories,
    productCategories,
    medicalConditions,
  };
}

// ---------------------------------------------------------------------------
// Pacientes ficticios
// ---------------------------------------------------------------------------

interface PatientSeed {
  firstName: string;
  lastName: string;
  documentNumber: string;
  birthDate: Date;
  sex: string;
  phone: string;
  email?: string;
  city: string;
  occupation?: string;
  historyNumber: string;
}

const PATIENT_SEEDS: PatientSeed[] = [
  { firstName: "Juan", lastName: "Pérez", documentNumber: "0912345678", birthDate: new Date(1992, 2, 14), sex: "M", phone: "+593 99 123 4567", email: "juan.perez@example.com", city: "Guayaquil", occupation: "Ingeniero", historyNumber: "HC-0001" },
  { firstName: "María", lastName: "Gómez", documentNumber: "0923456789", birthDate: new Date(1988, 7, 2), sex: "F", phone: "+593 99 234 5678", email: "maria.gomez@example.com", city: "Guayaquil", occupation: "Docente", historyNumber: "HC-0002" },
  { firstName: "Pedro", lastName: "Ramírez", documentNumber: "0934567890", birthDate: new Date(1975, 11, 25), sex: "M", phone: "+593 99 345 6789", city: "Guayaquil", historyNumber: "HC-0003" },
  { firstName: "Lucía", lastName: "Fernández", documentNumber: "0945678901", birthDate: new Date(1995, 4, 9), sex: "F", phone: "+593 99 456 7890", email: "lucia.fernandez@example.com", city: "Samborondón", historyNumber: "HC-0004" },
  { firstName: "Andrés", lastName: "Vega", documentNumber: "0956789012", birthDate: new Date(1982, 0, 30), sex: "M", phone: "+593 99 567 8901", city: "Guayaquil", occupation: "Abogado", historyNumber: "HC-0005" },
  { firstName: "Sofía", lastName: "Castillo", documentNumber: "0967890123", birthDate: new Date(2000, 9, 17), sex: "F", phone: "+593 99 678 9012", email: "sofia.castillo@example.com", city: "Durán", historyNumber: "HC-0006" },
  { firstName: "Diego", lastName: "Morales", documentNumber: "0978901234", birthDate: new Date(1990, 6, 5), sex: "M", phone: "+593 99 789 0123", city: "Guayaquil", historyNumber: "HC-0007" },
  { firstName: "Camila", lastName: "Rojas", documentNumber: "0989012345", birthDate: new Date(1998, 1, 22), sex: "F", phone: "+593 99 890 1234", email: "camila.rojas@example.com", city: "Guayaquil", historyNumber: "HC-0008" },
  { firstName: "Jorge", lastName: "Salazar", documentNumber: "0990123456", birthDate: new Date(1965, 8, 11), sex: "M", phone: "+593 99 901 2345", city: "Guayaquil", occupation: "Comerciante", historyNumber: "HC-0009" },
  { firstName: "Daniela", lastName: "Mena", documentNumber: "0901234567", birthDate: new Date(1993, 3, 28), sex: "F", phone: "+593 99 012 3456", email: "daniela.mena@example.com", city: "Samborondón", historyNumber: "HC-0010" },
  { firstName: "Ricardo", lastName: "Álvarez", documentNumber: "0911122233", birthDate: new Date(1985, 10, 3), sex: "M", phone: "+593 98 111 2233", city: "Guayaquil", historyNumber: "HC-0011" },
  { firstName: "Valeria", lastName: "Santos", documentNumber: "0922233344", birthDate: new Date(2005, 5, 19), sex: "F", phone: "+593 98 222 3344", city: "Guayaquil", historyNumber: "HC-0012" },
  { firstName: "Mauricio", lastName: "Cárdenas", documentNumber: "0933344455", birthDate: new Date(1978, 2, 7), sex: "M", phone: "+593 98 333 4455", city: "Durán", historyNumber: "HC-0013" },
  { firstName: "Gabriela", lastName: "Núñez", documentNumber: "0944455566", birthDate: new Date(1991, 9, 13), sex: "F", phone: "+593 98 444 5566", email: "gabriela.nunez@example.com", city: "Guayaquil", historyNumber: "HC-0014" },
  { firstName: "Esteban", lastName: "Quintero", documentNumber: "0955566677", birthDate: new Date(1989, 11, 1), sex: "M", phone: "+593 98 555 6677", city: "Guayaquil", historyNumber: "HC-0015" },
  { firstName: "Isabella", lastName: "Montero", documentNumber: "0966677788", birthDate: new Date(1997, 6, 24), sex: "F", phone: "+593 98 666 7788", city: "Samborondón", historyNumber: "HC-0016" },
];

async function seedPatients(
  clinic: { id: string },
  dentist1: { id: string },
  dentist2: { id: string },
) {
  const patients: {
    id: string;
    firstName: string;
    lastName: string;
    historyNumber: string;
  }[] = [];

  for (let i = 0; i < PATIENT_SEEDS.length; i++) {
    const seed = PATIENT_SEEDS[i];
    const preferred = i % 3 === 0 ? dentist2.id : dentist1.id;
    const patient = await prisma.patient.create({
      data: {
        clinicId: clinic.id,
        historyNumber: seed.historyNumber,
        firstName: seed.firstName,
        lastName: seed.lastName,
        documentType: "Cédula",
        documentNumber: seed.documentNumber,
        birthDate: seed.birthDate,
        sex: seed.sex,
        phone: seed.phone,
        altPhone: seed.phone,
        email: seed.email,
        city: seed.city,
        occupation: seed.occupation,
        maritalStatus: i % 2 === 0 ? "Soltero(a)" : "Casado(a)",
        emergencyContactName: `${seed.firstName === "Juan" ? "Rosa" : "Contacto"} ${seed.lastName}`,
        emergencyContactPhone: seed.phone,
        insurer: i % 4 === 0 ? "Seguros del Pacífico" : null,
        referralSource: ["Recomendación", "Redes sociales", "Google", "Caminando"][i % 4],
        preferredProfessionalId: preferred,
        generalObservations: i % 5 === 0 ? "Paciente prefiere atención por las mañanas." : null,
      },
    });

    // Alergias en algunos pacientes
    if (i % 5 === 0) {
      await prisma.patientAllergy.create({
        data: {
          patientId: patient.id,
          allergen: "Penicilina",
          reaction: "Urticaria",
          severity: "SEVERE",
          observations: "Confirmada por alergólogo en 2023",
        },
      });
    }
    if (i % 7 === 0) {
      await prisma.patientAllergy.create({
        data: {
          patientId: patient.id,
          allergen: "Látex",
          reaction: "Dermatitis de contacto",
          severity: "MODERATE",
        },
      });
    }

    // Antecedentes en algunos pacientes
    if (i % 6 === 1) {
      await prisma.patientMedicalHistory.create({
        data: { patientId: patient.id, conditionId: (await prisma.medicalCondition.findUnique({ where: { code: "HTA" } }))!.id, details: "Controlada con medicación", sinceDate: new Date(2019, 0, 1) },
      });
    }
    if (i % 8 === 3) {
      await prisma.patientMedicalHistory.create({
        data: { patientId: patient.id, conditionId: (await prisma.medicalCondition.findUnique({ where: { code: "DIA" } }))!.id, details: "Tipo 2", sinceDate: new Date(2020, 5, 1) },
      });
    }

    // Medicamentos actuales
    if (i % 4 === 0) {
      await prisma.patientMedication.create({
        data: {
          patientId: patient.id,
          name: "Losartán",
          dose: "50 mg",
          frequency: "1 vez al día",
          reason: "Hipertensión",
          sinceDate: new Date(2023, 0, 15),
        },
      });
    }

    // Hábitos
    if (i % 3 === 0) {
      await prisma.patientHabit.create({
        data: { patientId: patient.id, habitType: "TOBACCO", value: "5 cigarrillos/día" },
      });
    }
    await prisma.patientHabit.create({
      data: { patientId: patient.id, habitType: "ORAL_HYGIENE", value: "Cepillado 2 veces/día, sin hilo dental" },
    });

    // Representante para menores
    if (seed.birthDate > new Date(2004, 0, 1)) {
      await prisma.patientGuardian.create({
        data: {
          patientId: patient.id,
          fullName: `${seed.firstName === "Valeria" ? "Patricia" : "Padre/Madre"} de familia`,
          relationship: "Madre",
          documentNumber: seed.documentNumber.replace(/^0/, "1"),
          phone: seed.phone,
          authorization: true,
        },
      });
    }

    patients.push({ id: patient.id, firstName: seed.firstName, lastName: seed.lastName, historyNumber: seed.historyNumber });
  }

  return patients;
}

// ---------------------------------------------------------------------------
// Citas
// ---------------------------------------------------------------------------

async function seedAppointments(
  clinic: { id: string },
  patients: { id: string }[],
  dentist1: { id: string },
  dentist2: { id: string },
  catalogs: { appointmentTypes: { id: string }[] },
) {
  const now = new Date();
  const at = (dayOffset: number, hour: number, minute = 0) => {
    const d = startOfDay(addDays(now, dayOffset));
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  const createAppointment = async ({
    patientId,
    professionalId,
    appointmentTypeId,
    status,
    startAt,
    reason,
    createdDaysAgo,
    cancelledReason,
  }: {
    patientId: string;
    professionalId: string;
    appointmentTypeId: string;
    status: string;
    startAt: Date;
    reason?: string;
    createdDaysAgo: number;
    cancelledReason?: string;
  }) => {
    const duration = 30;
    const appointment = await prisma.appointment.create({
      data: {
        clinicId: clinic.id,
        patientId,
        professionalId,
        appointmentTypeId,
        status: status as never,
        startAt,
        endAt: new Date(startAt.getTime() + duration * 60000),
        durationMinutes: duration,
        reason: reason ?? null,
        cancellationReason: cancelledReason ?? null,
        createdAt: subDays(now, createdDaysAgo),
        statusHistory: {
          create: [
            { toStatus: "SCHEDULED" as never, createdAt: subDays(now, createdDaysAgo) },
            ...(status !== "SCHEDULED" ? [{ toStatus: status as never, createdAt: subDays(now, createdDaysAgo - 1) }] : []),
          ],
        },
      },
    });
    return appointment;
  };

  const [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14] = patients;
  const type = (i: number) => catalogs.appointmentTypes[i % catalogs.appointmentTypes.length].id;

  // Citas pasadas
  await createAppointment({ patientId: p1.id, professionalId: dentist1.id, appointmentTypeId: type(0), status: "COMPLETED", startAt: at(-30, 9, 0), reason: "Primera consulta", createdDaysAgo: 35 });
  await createAppointment({ patientId: p2.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "COMPLETED", startAt: at(-25, 10, 0), reason: "Control", createdDaysAgo: 30 });
  await createAppointment({ patientId: p3.id, professionalId: dentist2.id, appointmentTypeId: type(2), status: "COMPLETED", startAt: at(-20, 11, 30), reason: "Limpieza", createdDaysAgo: 25 });
  await createAppointment({ patientId: p4.id, professionalId: dentist1.id, appointmentTypeId: type(0), status: "NO_SHOW", startAt: at(-15, 9, 30), reason: "Primera consulta", createdDaysAgo: 20 });
  await createAppointment({ patientId: p5.id, professionalId: dentist2.id, appointmentTypeId: type(3), status: "CANCELLED_BY_PATIENT", startAt: at(-12, 14, 0), reason: "Ortodoncia", createdDaysAgo: 18, cancelledReason: "Problema personal" });
  await createAppointment({ patientId: p6.id, professionalId: dentist1.id, appointmentTypeId: type(4), status: "COMPLETED", startAt: at(-10, 15, 0), reason: "Restauración 16", createdDaysAgo: 15 });
  await createAppointment({ patientId: p1.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "COMPLETED", startAt: at(-7, 8, 30), reason: "Inicio endodoncia 26", createdDaysAgo: 12 });
  await createAppointment({ patientId: p7.id, professionalId: dentist1.id, appointmentTypeId: type(7), status: "COMPLETED", startAt: at(-5, 12, 0), reason: "Emergencia dolor", createdDaysAgo: 8 });
  await createAppointment({ patientId: p8.id, professionalId: dentist2.id, appointmentTypeId: type(3), status: "RESCHEDULED", startAt: at(-4, 16, 0), reason: "Ortodoncia", createdDaysAgo: 10 });

  // Citas de HOY
  await createAppointment({ patientId: p9.id, professionalId: dentist1.id, appointmentTypeId: type(0), status: "CONFIRMED", startAt: at(0, 9, 0), reason: "Primera consulta", createdDaysAgo: 3 });
  await createAppointment({ patientId: p10.id, professionalId: dentist1.id, appointmentTypeId: type(2), status: "PATIENT_ARRIVED", startAt: at(0, 10, 0), reason: "Limpieza", createdDaysAgo: 2 });
  await createAppointment({ patientId: p1.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "SCHEDULED", startAt: at(0, 11, 0), reason: "Continuación endodoncia 26", createdDaysAgo: 7 });
  await createAppointment({ patientId: p2.id, professionalId: dentist2.id, appointmentTypeId: type(3), status: "CONFIRMED", startAt: at(0, 11, 30), reason: "Control ortodoncia", createdDaysAgo: 4 });
  await createAppointment({ patientId: p3.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "SCHEDULED", startAt: at(0, 14, 30), reason: "Control post-extracción", createdDaysAgo: 5 });
  await createAppointment({ patientId: p4.id, professionalId: dentist1.id, appointmentTypeId: type(7), status: "PENDING_CONFIRMATION", startAt: at(0, 15, 30), reason: "Dolor pieza 36", createdDaysAgo: 1 });

  // Citas futuras
  await createAppointment({ patientId: p5.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "CONFIRMED", startAt: at(1, 9, 30), reason: "Control", createdDaysAgo: 3 });
  await createAppointment({ patientId: p6.id, professionalId: dentist1.id, appointmentTypeId: type(5), status: "CONFIRMED", startAt: at(1, 11, 0), reason: "Endodoncia 36", createdDaysAgo: 6 });
  await createAppointment({ patientId: p7.id, professionalId: dentist2.id, appointmentTypeId: type(3), status: "SCHEDULED", startAt: at(1, 16, 0), reason: "Evaluación ortodoncia", createdDaysAgo: 2 });
  await createAppointment({ patientId: p8.id, professionalId: dentist1.id, appointmentTypeId: type(2), status: "CONFIRMED", startAt: at(2, 10, 30), reason: "Limpieza", createdDaysAgo: 4 });
  await createAppointment({ patientId: p1.id, professionalId: dentist1.id, appointmentTypeId: type(5), status: "SCHEDULED", startAt: at(4, 10, 0), reason: "Finalización endodoncia 26", createdDaysAgo: 7 });
  await createAppointment({ patientId: p2.id, professionalId: dentist2.id, appointmentTypeId: type(3), status: "PENDING_CONFIRMATION", startAt: at(6, 11, 0), reason: "Control ortodoncia", createdDaysAgo: 1 });
  await createAppointment({ patientId: p3.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "SCHEDULED", startAt: at(8, 9, 0), reason: "Evaluación prótesis", createdDaysAgo: 5 });
  await createAppointment({ patientId: p9.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "SCHEDULED", startAt: at(10, 14, 0), reason: "Entrega de plan de tratamiento", createdDaysAgo: 2 });
  await createAppointment({ patientId: p10.id, professionalId: dentist2.id, appointmentTypeId: type(4), status: "SCHEDULED", startAt: at(12, 9, 30), reason: "Restauración 24", createdDaysAgo: 3 });
  await createAppointment({ patientId: p11.id, professionalId: dentist1.id, appointmentTypeId: type(0), status: "SCHEDULED", startAt: at(15, 10, 30), reason: "Primera consulta", createdDaysAgo: 1 });
  await createAppointment({ patientId: p12.id, professionalId: dentist1.id, appointmentTypeId: type(7), status: "PENDING_CONFIRMATION", startAt: at(18, 16, 0), reason: "Evaluación dolor", createdDaysAgo: 1 });
  await createAppointment({ patientId: p13.id, professionalId: dentist2.id, appointmentTypeId: type(3), status: "SCHEDULED", startAt: at(21, 11, 30), reason: "Ortodoncia brackets", createdDaysAgo: 6 });
  await createAppointment({ patientId: p14.id, professionalId: dentist1.id, appointmentTypeId: type(6), status: "SCHEDULED", startAt: at(25, 9, 0), reason: "Evaluación cirugía 48", createdDaysAgo: 4 });
  await createAppointment({ patientId: p1.id, professionalId: dentist1.id, appointmentTypeId: type(1), status: "SCHEDULED", startAt: at(28, 11, 0), reason: "Control post-endodoncia", createdDaysAgo: 6 });
}

// ---------------------------------------------------------------------------
// Odontograma
// ---------------------------------------------------------------------------

async function seedOdontograms(
  clinic: { id: string },
  patients: { id: string }[],
  dentist1: { id: string },
) {
  const [p1, p2, p3, p4, p5, p6] = patients;
  const conditions = await prisma.toothCondition.findMany({ where: { clinicId: clinic.id } });
  const byCode = (code: string) => conditions.find((c) => c.code === code)!;

  const entry = (
    patientId: string,
    toothNumber: number,
    conditionCode: string,
    opts: { surface?: string; entryType?: string; daysAgo?: number; notes?: string } = {},
  ) =>
    prisma.odontogramEntry.create({
      data: {
        clinicId: clinic.id,
        patientId,
        toothNumber,
        surface: (opts.surface as never) ?? null,
        conditionId: byCode(conditionCode).id,
        entryType: (opts.entryType as never) ?? "STATUS",
        notes: opts.notes ?? null,
        performedAt: subDays(new Date(), opts.daysAgo ?? 0),
        professionalId: dentist1.id,
      },
    });

  // Paciente 1: endodoncia 26 en curso
  for (const tooth of [11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48]) {
    await entry(p1.id, tooth, "SAN");
  }
  await entry(p1.id, 26, "CAR", { surface: "OCCLUSAL", entryType: "STATUS", daysAgo: 40, notes: "Caries profunda detectada en primera consulta" });
  await entry(p1.id, 26, "ENDO", { surface: "FULL", entryType: "PERFORMED", daysAgo: 7, notes: "Apertura cameral e inicio de endodoncia" });
  await entry(p1.id, 26, "PEN", { surface: "FULL", entryType: "RECOMMENDED", daysAgo: 0, notes: "Finalizar endodoncia y corona" });
  await entry(p1.id, 16, "OBT", { surface: "OCCLUSAL", entryType: "PERFORMED", daysAgo: 90, notes: "Restauración de resina" });

  // Paciente 2: ortodoncia con brackets
  for (const tooth of [14, 15, 16, 17, 24, 25, 26, 27, 34, 35, 36, 37, 44, 45, 46, 47]) {
    await entry(p2.id, tooth, "SAN");
  }
  await entry(p2.id, 21, "COR", { entryType: "STATUS", daysAgo: 200 });
  await entry(p2.id, 22, "COR", { entryType: "STATUS", daysAgo: 200 });
  await entry(p2.id, 11, "MOV", { entryType: "STATUS", daysAgo: 30, notes: "Movilidad leve grado 1" });

  // Paciente 3: extracción reciente
  for (const tooth of [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48]) {
    await entry(p3.id, tooth, "SAN");
  }
  await entry(p3.id, 36, "EXT", { entryType: "RECOMMENDED", daysAgo: 20, notes: "Extracción indicada por caries extensa" });
  await entry(p3.id, 36, "AUS", { entryType: "PERFORMED", daysAgo: 8, notes: "Extracción realizada sin complicaciones" });

  // Paciente 4: caries múltiples (no asistió)
  await entry(p4.id, 16, "CAR", { surface: "OCCLUSAL" });
  await entry(p4.id, 26, "CAR", { surface: "OCCLUSAL" });
  await entry(p4.id, 46, "CAR", { surface: "MESIAL" });
  await entry(p4.id, 36, "PEN", { entryType: "RECOMMENDED", notes: "Endodoncia pendiente de agendar" });

  // Paciente 5: restauraciones previas
  for (const tooth of [16, 17, 26, 27, 36, 37, 46, 47]) {
    await entry(p5.id, tooth, "OBT", { surface: "OCCLUSAL", daysAgo: 300 });
  }
  await entry(p5.id, 14, "CAR", { surface: "DISTAL", notes: "Caries recurrente" });

  // Paciente 6: blanqueamiento e implante
  await entry(p6.id, 21, "IMP", { entryType: "PERFORMED", daysAgo: 60, notes: "Implante colocado con corona provisional" });
  await entry(p6.id, 11, "OBT", { surface: "VESTIBULAR", daysAgo: 45 });
}

// ---------------------------------------------------------------------------
// Tratamientos, cargos y pagos
// ---------------------------------------------------------------------------

async function seedTreatmentsAndBilling(
  clinic: { id: string },
  patients: { id: string }[],
  dentist1: { id: string },
  dentist2: { id: string },
  admin: { id: string },
  receptionist: { id: string },
) {
  const procedures = await prisma.procedureCatalog.findMany({ where: { clinicId: clinic.id } });
  const byCode = (code: string) => procedures.find((p) => p.code === code)!;
  const price = (code: string) => Number(byCode(code).price);
  const methods = await prisma.paymentMethod.findMany({ where: { clinicId: clinic.id } });
  const cashMethod = methods.find((m) => m.name === "Efectivo")!;
  const cardMethod = methods.find((m) => m.name === "Tarjeta")!;
  const transferMethod = methods.find((m) => m.name === "Transferencia")!;

  const [p1, p2, p3, p6, p4] = patients;

  // --- Plan 1: Endodoncia + corona (Paciente 1) — en progreso con pagos
  const plan1 = await prisma.treatmentPlan.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      name: "Endodoncia 26 + corona",
      date: subDays(new Date(), 7),
      professionalId: dentist1.id,
      status: "STARTED",
      observations: "Plan aceptado por el paciente",
      items: {
        create: [
          { clinicId: clinic.id, procedureCatalogId: byCode("EVAL").id, quantity: 1, unitPrice: price("EVAL"), subtotal: price("EVAL"), status: "COMPLETED", completedAt: subDays(new Date(), 30), sortOrder: 1 },
          { clinicId: clinic.id, procedureCatalogId: byCode("ENDO2").id, quantity: 1, unitPrice: price("ENDO2"), subtotal: price("ENDO2"), status: "STARTED", sortOrder: 2, toothNumber: 26 },
          { clinicId: clinic.id, procedureCatalogId: byCode("COR1").id, quantity: 1, unitPrice: price("COR1"), subtotal: price("COR1"), status: "APPROVED", sortOrder: 3, toothNumber: 26 },
        ],
      },
    },
    include: { items: true },
  });

  // Cargo 1: Endodoncia (pago parcial)
  const endoItem = plan1.items.find((i) => i.procedureCatalogId === byCode("ENDO2").id)!;
  const endoCharge = await prisma.charge.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      treatmentPlanId: plan1.id,
      treatmentItemId: endoItem.id,
      description: "Endodoncia molar 26",
      amount: price("ENDO2"),
      discount: 0,
      total: price("ENDO2"),
      paid: 150,
      balance: price("ENDO2") - 150,
      status: "PARTIALLY_PAID",
      createdById: receptionist.id,
    },
  });
  await prisma.payment.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      amount: 150,
      methodId: cashMethod.id,
      reference: "Pago inicial",
      observations: "50% del valor de la endodoncia",
      receiptNumber: 1,
      receivedById: receptionist.id,
      date: subDays(new Date(), 7),
      allocations: { create: [{ chargeId: endoCharge.id, amount: 150 }] },
    },
  });

  // Cargo 2: Corona (pendiente)
  const crownItem = plan1.items.find((i) => i.procedureCatalogId === byCode("COR1").id)!;
  await prisma.charge.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      treatmentPlanId: plan1.id,
      treatmentItemId: crownItem.id,
      description: "Corona de porcelana 26",
      amount: price("COR1"),
      discount: 0,
      total: price("COR1"),
      paid: 0,
      balance: price("COR1"),
      status: "PENDING",
      createdById: receptionist.id,
    },
  });

  // --- Plan 2: Limpieza (Paciente 2) — pagada
  const plan2 = await prisma.treatmentPlan.create({
    data: {
      clinicId: clinic.id,
      patientId: p2.id,
      name: "Limpieza y profilaxis",
      date: subDays(new Date(), 20),
      professionalId: dentist1.id,
      status: "COMPLETED",
      items: {
        create: [
          { clinicId: clinic.id, procedureCatalogId: byCode("PROF").id, quantity: 1, unitPrice: price("PROF"), subtotal: price("PROF"), status: "COMPLETED", completedAt: subDays(new Date(), 20) },
        ],
      },
    },
    include: { items: true },
  });
  const profItem = plan2.items[0];
  const profCharge = await prisma.charge.create({
    data: {
      clinicId: clinic.id,
      patientId: p2.id,
      treatmentPlanId: plan2.id,
      treatmentItemId: profItem.id,
      description: "Profilaxis (limpieza)",
      amount: price("PROF"),
      discount: 0,
      total: price("PROF"),
      paid: price("PROF"),
      balance: 0,
      status: "PAID",
      createdById: receptionist.id,
    },
  });
  await prisma.payment.create({
    data: {
      clinicId: clinic.id,
      patientId: p2.id,
      amount: price("PROF"),
      methodId: cardMethod.id,
      receiptNumber: 2,
      receivedById: receptionist.id,
      date: subDays(new Date(), 20),
      allocations: { create: [{ chargeId: profCharge.id, amount: price("PROF") }] },
    },
  });

  // --- Plan 3: Ortodoncia (Paciente 5/6) — en progreso, pagos parciales
  const plan3 = await prisma.treatmentPlan.create({
    data: {
      clinicId: clinic.id,
      patientId: p6.id,
      name: "Ortodoncia brackets",
      date: subDays(new Date(), 15),
      professionalId: dentist2.id,
      status: "STARTED",
      observations: "Tratamiento de 18 meses aprox.",
      items: {
        create: [
          { clinicId: clinic.id, procedureCatalogId: byCode("ORT1").id, quantity: 1, unitPrice: price("ORT1"), subtotal: price("ORT1"), status: "COMPLETED", completedAt: subDays(new Date(), 15), sortOrder: 1 },
          { clinicId: clinic.id, procedureCatalogId: byCode("ORTM").id, quantity: 12, unitPrice: price("ORTM"), discount: 0, subtotal: price("ORTM") * 12, status: "APPROVED", sortOrder: 2 },
        ],
      },
    },
    include: { items: true },
  });

  const orthoCharge = await prisma.charge.create({
    data: {
      clinicId: clinic.id,
      patientId: p6.id,
      treatmentPlanId: plan3.id,
      description: "Ortodoncia (brackets + controles)",
      amount: price("ORT1") + price("ORTM") * 12,
      discount: 0,
      total: price("ORT1") + price("ORTM") * 12,
      paid: 300,
      balance: price("ORT1") + price("ORTM") * 12 - 300,
      status: "PARTIALLY_PAID",
      createdById: admin.id,
    },
  });
  await prisma.payment.create({
    data: {
      clinicId: clinic.id,
      patientId: p6.id,
      amount: 300,
      methodId: transferMethod.id,
      reference: "Abono inicial ortodoncia",
      receiptNumber: 3,
      receivedById: admin.id,
      date: subDays(new Date(), 15),
      allocations: { create: [{ chargeId: orthoCharge.id, amount: 300 }] },
    },
  });

  // --- Plan 4: Extracción (Paciente 3) — pagada hoy
  const plan4 = await prisma.treatmentPlan.create({
    data: {
      clinicId: clinic.id,
      patientId: p3.id,
      name: "Extracción 36",
      date: subDays(new Date(), 8),
      professionalId: dentist1.id,
      status: "COMPLETED",
      items: {
        create: [
          { clinicId: clinic.id, procedureCatalogId: byCode("EXT1").id, quantity: 1, unitPrice: price("EXT1"), subtotal: price("EXT1"), status: "COMPLETED", completedAt: subDays(new Date(), 8), toothNumber: 36 },
        ],
      },
    },
    include: { items: true },
  });
  const extCharge = await prisma.charge.create({
    data: {
      clinicId: clinic.id,
      patientId: p3.id,
      treatmentPlanId: plan4.id,
      description: "Extracción simple 36",
      amount: price("EXT1"),
      discount: 0,
      total: price("EXT1"),
      paid: price("EXT1"),
      balance: 0,
      status: "PAID",
      createdById: receptionist.id,
    },
  });
  await prisma.payment.create({
    data: {
      clinicId: clinic.id,
      patientId: p3.id,
      amount: price("EXT1"),
      methodId: cashMethod.id,
      receiptNumber: 4,
      receivedById: receptionist.id,
      date: subDays(new Date(), 8),
      allocations: { create: [{ chargeId: extCharge.id, amount: price("EXT1") }] },
    },
  });

  // --- Plan 5: Pendiente por cobrar (Paciente 4) — no asistió a cita
  const plan5 = await prisma.treatmentPlan.create({
    data: {
      clinicId: clinic.id,
      patientId: p4.id,
      name: "Restauraciones 16, 26 y 46",
      date: subDays(new Date(), 12),
      professionalId: dentist1.id,
      status: "PROPOSED",
      items: {
        create: [
          { clinicId: clinic.id, procedureCatalogId: byCode("RES1").id, quantity: 3, unitPrice: price("RES1"), subtotal: price("RES1") * 3, status: "BUDGETED", toothNumber: 16 },
        ],
      },
    },
    include: { items: true },
  });
  await prisma.charge.create({
    data: {
      clinicId: clinic.id,
      patientId: p4.id,
      treatmentPlanId: plan5.id,
      description: "Restauraciones múltiples",
      amount: price("RES1") * 3,
      discount: 10,
      total: price("RES1") * 3 - 10,
      paid: 0,
      balance: price("RES1") * 3 - 10,
      status: "PENDING",
      createdById: receptionist.id,
    },
  });

  // --- Consultas y evoluciones de ejemplo
  const p1First = await prisma.consultation.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      professionalId: dentist1.id,
      reason: "Dolor en pieza 26 al masticar",
      date: subDays(new Date(), 30),
      symptoms: {
        create: [
          { symptomId: (await prisma.symptom.findFirst({ where: { clinicId: clinic.id, name: "Dolor" } }))!.id, intensity: "intenso", duration: "3 semanas", location: "Pieza 26" },
          { symptomId: (await prisma.symptom.findFirst({ where: { clinicId: clinic.id, name: "Sensibilidad" } }))!.id, intensity: "moderado", location: "Pieza 26" },
        ],
      },
      painAssessment: { create: { scale: 7, zone: "Pieza 26", type: "Punzante", duration: "3 semanas", triggers: "Al masticar y con frío" } },
      vitalSigns: { create: { bloodPressureSystolic: 120, bloodPressureDiastolic: 80, heartRate: 72, temperature: 36.5 } },
      diagnoses: {
        create: [
          { clinicId: clinic.id, patientId: p1.id, diagnosisId: (await prisma.diagnosis.findFirst({ where: { name: "Pulpitis" } }))!.id, toothNumber: 26, severity: "severo", description: "Pulpitis irreversible", date: subDays(new Date(), 30), professionalId: dentist1.id },
        ],
      },
      odontogramEntries: {
        create: [
          {
            clinicId: clinic.id,
            patientId: p1.id,
            toothNumber: 26,
            surface: "OCCLUSAL",
            conditionId: (await prisma.toothCondition.findFirst({ where: { clinicId: clinic.id, code: "CAR" } }))!.id,
            entryType: "STATUS",
            notes: "Caries profunda detectada en primera consulta",
            performedAt: subDays(new Date(), 30),
            professionalId: dentist1.id,
          },
        ],
      },
      evolutions: {
        create: [
          {
            clinicId: clinic.id,
            patientId: p1.id,
            professionalId: dentist1.id,
            date: subDays(new Date(), 30),
            reason: "Primera consulta por dolor",
            currentSymptoms: "Dolor punzante al masticar, sensibilidad al frío",
            examinationPerformed: "Examen clínico y radiografía periapical",
            diagnosisText: "Pulpitis irreversible 26",
            proceduresPerformed: "Evaluación y radiografía",
            indications: "Evitar masticar del lado derecho, analgesia si dolor",
            observations: "Se recomienda inicio de endodoncia",
            nextRecommendation: "Iniciar tratamiento de endodoncia",
            suggestedNextAppointmentDate: subDays(new Date(), 23),
            status: "CLOSED",
          },
        ],
      },
    },
  });

  await prisma.clinicalEvolution.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      consultationId: p1First.id,
      professionalId: dentist1.id,
      date: subDays(new Date(), 7),
      reason: "Inicio de endodoncia 26",
      currentSymptoms: "Dolor intermitente controlado",
      examinationPerformed: "Aislamiento y apertura cameral",
      proceduresPerformed: "Apertura cameral, extirpación pulpar, medicación intraconducto",
      anesthesiaUsed: "Articaína 4% 1.8 ml",
      materialsUsed: "Hidróxido de calcio, cemento temporal",
      indications: "No morder con la pieza 26, analgesia si dolor",
      observations: "Paciente toleró el procedimiento sin complicaciones",
      nextRecommendation: "Finalizar endodoncia y valorar corona",
      status: "OPEN",
    },
  });

  // Receta de ejemplo
  await prisma.prescription.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      professionalId: dentist1.id,
      date: subDays(new Date(), 7),
      recommendations: "Tomar con alimentos. No conducir si presenta somnolencia.",
      warnings: "Si aparece hinchazón o fiebre, acudir de inmediato a la clínica.",
      items: {
        create: [
          { medicationName: "Ibuprofeno", presentation: "Tabletas", concentration: "400 mg", dose: "1 tableta", frequency: "Cada 8 horas por 3 días", duration: "3 días", route: "Oral", instructions: "Después de las comidas" },
          { medicationName: "Amoxicilina", presentation: "Cápsulas", concentration: "500 mg", dose: "1 cápsula", frequency: "Cada 12 horas por 7 días", duration: "7 días", route: "Oral", instructions: "Completar el tratamiento" },
        ],
      },
    },
  });

  // Presupuesto de ejemplo (Paciente 4)
  await prisma.budget.create({
    data: {
      clinicId: clinic.id,
      patientId: p4.id,
      number: 1,
      date: subDays(new Date(), 12),
      validUntil: addMonths(new Date(), 1),
      subtotal: price("RES1") * 3,
      discount: 10,
      tax: 0,
      total: price("RES1") * 3 - 10,
      status: "DELIVERED",
      conditions: "Vigencia 30 días. Incluye consulta de control postoperatorio.",
      createdById: receptionist.id,
      items: {
        create: [
          { procedureName: "Restauración resina 16", quantity: 1, unitPrice: price("RES1"), subtotal: price("RES1"), toothNumber: 16 },
          { procedureName: "Restauración resina 26", quantity: 1, unitPrice: price("RES1"), subtotal: price("RES1"), toothNumber: 26 },
          { procedureName: "Restauración resina 46", quantity: 1, unitPrice: price("RES1"), subtotal: price("RES1"), toothNumber: 46 },
        ],
      },
    },
  });

  // Notas internas
  await prisma.note.create({
    data: {
      clinicId: clinic.id,
      patientId: p1.id,
      kind: "ADMINISTRATIVE",
      title: "Acuerdo de pago",
      content: "El paciente solicita pagar la corona en dos cuotas. Aprobado por administración.",
      authorId: admin.id,
    },
  });
}

// ---------------------------------------------------------------------------
// Inventario
// ---------------------------------------------------------------------------

async function seedInventory(clinic: { id: string }) {
  const supplier = await prisma.supplier.create({
    data: {
      clinicId: clinic.id,
      companyName: "Dental Supply Ecuador S.A.",
      contactName: "Roberto Andrade",
      phone: "+593 4 300 0000",
      email: "ventas@dentalsupply.ec",
      address: "Zona Industrial, Guayaquil",
      notes: "Pago a 30 días",
    },
  });

  const categories = await prisma.productCategory.findMany({ where: { clinicId: clinic.id } });
  const cat = (name: string) => categories.find((c) => c.name === name)!.id;

  const items = [
    { code: "ART-001", name: "Articaína 4% (caja 50 carps)", category: "Anestésicos", unit: "caja", stock: 8, minStock: 5, cost: 45, lot: "L2401", expiryDate: addMonths(new Date(), 10), location: "Bodega A" },
    { code: "LID-002", name: "Lidocaína 2% (caja 50 carps)", category: "Anestésicos", unit: "caja", stock: 12, minStock: 5, cost: 32, lot: "L2398", expiryDate: addMonths(new Date(), 8), location: "Bodega A" },
    { code: "RES-003", name: "Resina composite A2 (jeringa 4g)", category: "Restauradores", unit: "jeringa", stock: 15, minStock: 10, cost: 28, lot: "R2403", expiryDate: addMonths(new Date(), 14), location: "Bodega B" },
    { code: "RES-004", name: "Resina composite A3 (jeringa 4g)", category: "Restauradores", unit: "jeringa", stock: 4, minStock: 10, cost: 28, lot: "R2401", expiryDate: addMonths(new Date(), 12), location: "Bodega B" },
    { code: "ADH-005", name: "Adhesivo universal (frasco 5ml)", category: "Restauradores", unit: "frasco", stock: 9, minStock: 6, cost: 35, lot: "A2402", expiryDate: addMonths(new Date(), 9), location: "Bodega B" },
    { code: "GUA-006", name: "Guantes de nitrilo M (caja 100)", category: "Bioseguridad", unit: "caja", stock: 3, minStock: 10, cost: 12, lot: "G2405", expiryDate: addMonths(new Date(), 18), location: "Bodega A" },
    { code: "GUA-007", name: "Guantes de nitrilo L (caja 100)", category: "Bioseguridad", unit: "caja", stock: 0, minStock: 10, cost: 12, lot: "G2405", expiryDate: addMonths(new Date(), 18), location: "Bodega A" },
    { code: "BAR-008", name: "Barbijos quirúrgicos (caja 50)", category: "Bioseguridad", unit: "caja", stock: 20, minStock: 10, cost: 6, lot: "B2401", expiryDate: addMonths(new Date(), 20), location: "Bodega A" },
    { code: "HIG-009", name: "Pasta profiláctica con flúor", category: "Higiene", unit: "tubo", stock: 14, minStock: 8, cost: 4, lot: "P2403", expiryDate: addMonths(new Date(), 6), location: "Consultorio 1" },
    { code: "ORT-010", name: "Brackets metálicos (kit 20)", category: "Ortodoncia", unit: "kit", stock: 6, minStock: 4, cost: 55, lot: "O2401", expiryDate: null, location: "Bodega B" },
    { code: "ORT-011", name: "Arcos NiTi 0.014 (pack 10)", category: "Ortodoncia", unit: "pack", stock: 2, minStock: 5, cost: 18, lot: "O2402", expiryDate: null, location: "Bodega B" },
    { code: "INS-012", name: "Selladores de luz (pack 10)", category: "Restauradores", unit: "pack", stock: 7, minStock: 5, cost: 22, lot: "S2401", expiryDate: addMonths(new Date(), 16), location: "Bodega B" },
  ] as const;

  let movementCounter = 0;
  for (const item of items) {
    const created = await prisma.inventoryItem.create({
      data: {
        clinicId: clinic.id,
        code: item.code,
        name: item.name,
        categoryId: cat(item.category),
        unit: item.unit,
        stock: item.stock,
        minStock: item.minStock,
        cost: item.cost,
        supplierId: supplier.id,
        lot: item.lot,
        expiryDate: item.expiryDate,
        location: item.location,
      },
    });
    movementCounter += 1;
    await prisma.inventoryMovement.create({
      data: {
        clinicId: clinic.id,
        itemId: created.id,
        type: "IN",
        quantity: item.stock,
        unitCost: item.cost,
        balanceAfter: item.stock,
        reason: "Inventario inicial",
        createdAt: subDays(new Date(), 60 - movementCounter),
      },
    });
  }
}

// ---------------------------------------------------------------------------
// Recordatorios
// ---------------------------------------------------------------------------

async function seedReminders(
  clinic: { id: string },
  patients: { id: string }[],
  dentist1: { id: string },
) {
  const [p1, p3, p4, p6, p9] = patients;

  await prisma.reminder.createMany({
    data: [
      { clinicId: clinic.id, patientId: p1.id, professionalId: dentist1.id, type: "RECALL", channel: "INTERNAL", title: "Control post-endodoncia", message: "Recordar control 3 semanas después de finalizar endodoncia.", dueDate: addDays(new Date(), 21), status: "PENDING" },
      { clinicId: clinic.id, patientId: p3.id, professionalId: dentist1.id, type: "RECALL", channel: "INTERNAL", title: "Valoración prótesis", message: "Evaluar opción de prótesis para pieza 36.", dueDate: addDays(new Date(), 14), status: "PENDING" },
      { clinicId: clinic.id, patientId: p4.id, professionalId: dentist1.id, type: "APPOINTMENT", channel: "INTERNAL", title: "Confirmar cita pendiente", message: "Paciente no asistió a su cita; confirmar reagendamiento.", dueDate: addDays(new Date(), 2), status: "PENDING" },
      { clinicId: clinic.id, patientId: p6.id, type: "PAYMENT", channel: "INTERNAL", title: "Saldo de ortodoncia", message: "Recordar abono mensual de ortodoncia.", dueDate: addDays(new Date(), 10), status: "PENDING" },
      { clinicId: clinic.id, patientId: p9.id, professionalId: dentist1.id, type: "RECALL", channel: "INTERNAL", title: "Control en 6 meses", message: "Control de rutina programado por el odontólogo.", dueDate: addMonths(new Date(), 6), status: "PENDING" },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("❌ Error en el seed:", error);
    await prisma.$disconnect();
    process.exit(1);
  });
