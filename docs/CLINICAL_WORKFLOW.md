# Flujo clínico — Dental Clinic Management System

Este documento describe el flujo operativo real de la clínica y cómo el sistema lo
soporta. Refleja el caso de uso completo del requerimiento (sección 60).

## Flujo completo de una atención

1. **Recepción** — la recepcionista inicia sesión (`/login`), registra al paciente
   (Fase 2: `/pacientes/nuevo`) con datos personales, contacto y representante si es menor.
2. **Antecedentes iniciales** — alergias, antecedentes médicos, medicamentos y hábitos
   (Fase 2), con ALERTA visual para alergias severas.
3. **Agenda** — la recepcionista crea la cita (`/agenda`, Fase 3): paciente, odontólogo,
   tipo, fecha/hora/duración, consultorio, motivo. El sistema valida doble reserva
   (`src/lib/appointment-utils.ts`) y disponibilidad del profesional.
4. **Llegada** — la recepcionista marca "Paciente llegó" (cambio de estado con historial).
5. **Atención** — el odontólogo abre la cita:
   - Revisa antecedentes y alertas en el perfil del paciente.
   - Registra la consulta (Fase 4): motivo, síntomas (catálogo + personalizados con
     intensidad/duración/ubicación), dolor (escala 0-10), signos vitales.
   - Marca el odontograma: caries en una pieza (estado + superficie); el historial
     conserva la entrada previa (append-only).
   - Agrega diagnóstico(s) desde el catálogo (preparado para códigos estandarizados).
   - Crea plan de tratamiento (Fase 5) con procedimientos y estados.
   - Registra la evolución (Fase 4); al cerrarla se vuelve documento histórico:
     modificar exige registrar motivo/usuario.
   - Opcional: receta (Fase 6) y órdenes (radiografía, referencia).
6. **Presupuesto** (Fase 7) — se genera desde el plan; estados borrador → entregado →
   aceptado/rechazado/vencido/convertido.
7. **Cobro** (Fase 7) — cargo por tratamiento; pagos parciales (p. ej. $300 de $800),
   asignación al cargo, saldo restante; comprobante imprimible con correlativo.
8. **Seguimiento** — se agenda la próxima cita; recordatorios internos (Fase 10) y
   controles ("vuelva en 6 meses") quedan registrados.

## Trazabilidad clínica (reglas inmutables)

- **Citas**: nunca se borran. Reprogramar crea una cita nueva con `rescheduledFromId`;
  la original queda `RESCHEDULED`; cada transición queda en `appointment_status_history`.
- **Odontograma**: append-only. El estado actual de una pieza es su última entrada.
- **Evoluciones**: OPEN/CLOSED. Cerrada = documento histórico (ediciones registradas).
- **Pagos**: inmutables; solo se agregan asignaciones.
- **Auditoría**: todas las acciones importantes quedan en `audit_logs`.

## Roles involucrados

| Paso                        | Rol                    |
| --------------------------- | ---------------------- |
| Registro de paciente        | Recepcionista          |
| Antecedentes                | Recepcionista/Odontólogo |
| Citas / agenda              | Recepcionista          |
| Consulta, odontograma, diagnóstico, evolución, receta | Odontólogo |
| Plan de tratamiento         | Odontólogo             |
| Presupuesto                 | Recepcionista (autorizada) / Odontólogo |
| Cargos y pagos              | Recepcionista / ADMIN  |
| Configuración y catálogos   | ADMIN                  |

## Notas clínicas vs administrativas

- `note.kind`: CLINICAL (solo odontólogo), ADMINISTRATIVE (recepción/admin),
  INTERNAL (solo admin). Permisos controlan visibilidad por tipo.

## Advertencia clínica

El sistema **registra** prescripciones y diagnósticos indicados por profesionales
autorizados; no sugiere medicamentos, dosis ni diagnósticos automáticos.
