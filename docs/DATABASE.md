# Base de datos — Dental Clinic Management System

PostgreSQL 16 + Prisma 7 (migraciones versionadas en `prisma/migrations`).

## Convenciones

- IDs: `cuid()` generados por la aplicación.
- Timestamps: `createdAt` / `updatedAt` en todas las entidades; `deletedAt` para soft-delete.
- Montos: `Decimal(10,2)`. La aritmética monetaria se hace en enteros (centavos)
  vía `src/lib/money.ts` para evitar errores de punto flotante.
- Aislamiento multi-clínica: casi todas las entidades de negocio tienen `clinicId`
  (FK → `clinics`). Un `clinicId` incorrecto nunca cruza datos entre clínicas.
- Estados: enums de PostgreSQL (nombres en MAYÚSCULAS, texto descriptivo en UI).
- El historial clínico **nunca se sobrescribe**: odontograma y evoluciones son
  append-only (con trazabilidad de quién/cuándo).

## Entidades (resumen)

### Tenencia y configuración
- `clinics` — datos de la clínica.
- `clinic_settings` — pares clave/valor JSON (horarios, moneda, preferencias).

### Autenticación y RBAC
- `users` — cuentas (email único por clínica, passwordHash bcrypt, activo).
- `roles` / `permissions` / `role_permissions` / `user_roles` — RBAC.
  Permiso = `module.action` (p. ej. `patients.create`). Ver ROLES_AND_PERMISSIONS.md.
- `sessions` — sesiones persistentes (tokenHash, expiración, revocación).
- `password_reset_tokens` — flujo de recuperación (token de un solo uso, 1 h).

### Profesionales y horarios
- `professionals` — odontólogos (link a `users`, especialidad, color de agenda, registro).
- `specialties` — catálogo administrable.
- `professional_schedules` — días laborales y horas por día.
- `schedule_exceptions` — vacaciones, ausencias, permisos, horarios especiales.
- `offices` — consultorios.

### Pacientes
- `patients` — datos personales, historia clínica (`historyNumber` único por clínica),
  datos adicionales (aseguradora, cómo conoció, profesional habitual).
- `patient_guardians` — representantes para menores.
- `patient_medical_history` — antecedentes (enfermedades, embarazo, cirugías...).
- `medical_conditions` — catálogo de antecedentes (ampliable).
- `patient_allergies` — alergias con severidad (ALERTA visual en ficha).
- `patient_medications` — medicamentos actuales.
- `patient_habits` — tabaco, alcohol, bruxismo, higiene.
- `patient_odontological_history` — antecedentes odontológicos.

### Citas
- `appointments` — cita completa (paciente, profesional, tipo, estado, horario, origen).
  Auto-referencia `rescheduledFromId` para reprogramaciones (la original nunca se borra;
  queda `RESCHEDULED` y el historial lo documenta).
- `appointment_status_history` — cada cambio de estado (quién, cuándo, motivo, metadata).
- `appointment_types` — catálogo (primera consulta, control, limpieza...).

### Historia clínica
- `consultations` — visita/consulta (motivo, fecha, profesional).
- `symptoms` + `consultation_symptoms` — síntomas (catálogo + personalizados).
- `pain_assessments` — escala 0-10, zona, tipo, desencadenantes.
- `vital_signs` — signos (PA, FC, temperatura, peso) — opcionales.
- `diagnoses` + `patient_diagnoses` — diagnósticos (catálogo con `code` para
  estandarización futura, p. ej. ICD-10).
- `tooth_conditions` + `odontogram_entries` — odontograma append-only: cada entrada
  registra pieza (FDI), superficie, estado, tipo (examinado/recomendado/realizado),
  profesional y fecha. El estado "actual" = última entrada por pieza.
- `clinical_evolutions` + `clinical_evolution_edits` — evolución con status OPEN/CLOSED;
  modificar una CLOSED registra quién/cuándo/qué.

### Tratamientos
- `procedure_catalog` — catálogo de procedimientos (código, precio, duración).
- `treatment_plans` — plan (estado: borrador → completado).
- `treatment_items` — procedimientos del plan (pieza, superficie, cantidad, precio,
  descuento, subtotal, estado, fecha de completado).

### Documentación
- `prescriptions` + `prescription_items` — recetas (el sistema registra la indicación
  del profesional; no sugiere medicamentos/dosis).
- `clinical_orders` — órdenes/indicaciones imprimibles (radiografía, referencia,
  postoperatorio, constancia...).
- `documents` + `document_categories` — archivos (storageKey privado, tipo, categoría).
- `consent_templates` + `informed_consents` — consentimientos con estados
  (pendiente/firmado/rechazado/revocado) y espacio para firma electrónica futura.
- `notes` — notas clínicas/administrativas/internas con permisos por tipo.

### Finanzas
- `budgets` + `budget_items` — presupuestos (subtotal, descuento, impuesto, total, vigencia).
- `charges` — cargos (monto, descuento, total, pagado, saldo, estado, anulación).
- `payments` + `payment_allocations` — pagos con **pagos parciales y múltiples cargos**.
  Cada pago tiene correlativo de comprobante; las asignaciones nunca se sobrescriben.
- `payment_methods` — catálogo (efectivo, tarjeta, transferencia...).
- `cash_registers` — apertura/cierre de caja (preparado para egresos futuros).

### Inventario
- `product_categories`, `suppliers`, `inventory_items` — productos (stock, mínimo,
  costo, lote, vencimiento).
- `inventory_movements` — **kardex**: el stock solo cambia mediante movimientos
  (entrada, salida, ajuste, uso clínico, vencimiento, pérdida), con saldo posterior.

### Recordatorios y auditoría
- `reminders` — recordatorios (cita, control "vuelva en X meses", pago) con canal
  (interno ahora; WhatsApp/email/SMS en el futuro) y estado.
- `audit_logs` — bitácora (usuario, acción, entidad, ID, antes/después, IP, agente).

## Índices principales

- `appointments (clinicId, startAt)`, `(professionalId, startAt)`, `(patientId, startAt)`
- `patients (clinicId, lastName, firstName)`, `(clinicId, documentNumber)`, único `(clinicId, historyNumber)`
- `users` único `(clinicId, email)`
- `payments (clinicId, date)`, `charges (clinicId, status)`
- `inventory_movements (itemId, createdAt)`
- `odontogram_entries (patientId, toothNumber, performedAt)`
- `audit_logs (entity, entityId)`, `(clinicId, createdAt)`

## Integridad (reglas de negocio en BD y servicios)

- Cita requiere paciente y profesional (FK NOT NULL).
- `endAt > startAt` validado en el servicio y en la lógica pura (`appointment-utils`).
- Montos no negativos (validación zod + aritmética en centavos).
- Pagos inmutables; solo se agregan asignaciones (historial completo).
- Procedimientos completados conservan `completedAt` + `completedById`.
- Inventario cambia solo vía movimientos (saldo posterior obligatorio).
- Emails validados con zod; campos requeridos controlados en servidor.

## Migraciones

Toda modificación estructural se hace con migraciones versionadas:

```bash
npx prisma migrate dev --name descripcion   # desarrollo
npx prisma migrate deploy                    # producción
```

## Seed

`npx prisma db seed` — datos ficticios (ver seed.ts). Incluye clínica, roles/permisos,
usuarios demo, 2 odontólogos, 16 pacientes, citas (pasadas/hoy/futuras), odontogramas,
tratamientos, cargos, pagos, inventario, recordatorios. Nunca utiliza personas reales.
