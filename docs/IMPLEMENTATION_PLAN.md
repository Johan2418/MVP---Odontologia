# Plan de implementación por fases

Metodología: cada fase termina solo cuando UI, backend, BD, permisos, validaciones,
errores y tests funcionan (criterio de aceptación general). Nunca se destruye lo
implementado en fases anteriores.

## ✅ Fase 1 — Fundamentos (completada)

- [x] Arquitectura y estructura del proyecto (Next.js 16 + TS strict + Tailwind v4)
- [x] Base de datos completa (Prisma 7, ~50 entidades, migración inicial)
- [x] Autenticación: login, logout, sesión persistente y revocable, cambio de
      contraseña, recuperación por correo (proveedor desacoplado)
- [x] RBAC: roles (ADMIN/ODONTOLOGIST/RECEPTIONIST/ASSISTANT), permisos por módulo,
      enforcement en backend, helpers de UI
- [x] Layout: sidebar filtrado por permisos, topbar, estados visuales
- [x] Dashboard: resumen del día, indicadores, accesos rápidos
- [x] Configuración: datos de clínica, horarios, 9 catálogos administrables
- [x] Usuarios: creación con roles, alta/baja
- [x] Auditoría: bitácora de acciones
- [x] Seed de demostración (16 pacientes, citas, odontogramas, pagos, inventario)
- [x] Tests unitarios (dinero, agenda, permisos), lint, typecheck, build

## ⏳ Fase 2 — Pacientes

- [ ] Listado con búsqueda (nombre, cédula, teléfono, correo, historia), filtros,
      ordenamiento y paginación
- [ ] Registro completo (datos personales, contacto, representante, ocupación...)
- [ ] Perfil con pestañas: resumen, historia clínica, odontograma, citas, tratamientos,
      evoluciones, recetas, documentos, presupuestos, pagos, observaciones, auditoría
- [ ] Antecedentes, alergias (alerta visual), medicamentos, hábitos
- [ ] Búsqueda global (topbar)

## ⏳ Fase 3 — Citas y agenda

- [ ] Calendario día/semana/mes, filtros (odontólogo, especialidad, estado, consultorio)
- [ ] Crear/editar/reprogramar/cancelar/confirmar/marcar llegada/iniciar/finalizar
- [ ] Validación de doble reserva y disponibilidad (schedule_exceptions)
- [ ] Historial de estados y reprogramaciones
- [ ] Recordatorios de citas (interno)

## ⏳ Fase 4 — Historia clínica

- [ ] Consulta: motivo, síntomas, dolor, signos vitales
- [ ] Odontograma visual interactivo (permanente/temporal, superficies, leyenda, historial)
- [ ] Diagnósticos (catálogo + personalizados)
- [ ] Evolución clínica con cierre y ediciones trazadas

## ⏳ Fase 5 — Tratamientos

- [ ] Catálogo de procedimientos (configurable)
- [ ] Planes de tratamiento con estados y procedimientos por pieza
- [ ] Vinculación con odontograma y presupuestos

## ⏳ Fase 6 — Documentación

- [ ] Recetas imprimibles (sin sugerencias automáticas de medicamentos)
- [ ] Órdenes/indicaciones (radiografía, referencia, postoperatorio, constancias)
- [ ] Subida de archivos con almacenamiento privado (radiografías, fotos, PDFs)
- [ ] Galería clínica (antes/durante/después, intraoral/extraoral)
- [ ] Consentimientos informados (plantillas, estados, firma futura)

## ⏳ Fase 7 — Finanzas

- [ ] Presupuestos (items, descuentos, impuestos, vigencia, estados)
- [ ] Cargos, pagos parciales, asignaciones, saldos
- [ ] Comprobante imprimible con correlativo
- [ ] Cuentas pendientes y caja (apertura/cierre, ingresos por día/odontólogo/tratamiento)

## ⏳ Fase 8 — Inventario

- [ ] Productos, categorías, proveedores
- [ ] Movimientos/kardex (entrada, salida, ajuste, uso clínico)
- [ ] Alertas de stock bajo, agotado y próximo a vencer

## ⏳ Fase 9 — Reportes

- [ ] Reportes de pacientes, citas, tratamientos, finanzas e inventario
- [ ] Filtros por rango de fechas
- [ ] Exportación CSV/PDF
- [ ] Timeline unificada del paciente (opcional)

## ⏳ Fase 10 — Calidad y despliegue

- [ ] Tests de integración (creación de paciente, cita, consulta, pago, inventario)
- [ ] Pruebas E2E (flujo completo: login → paciente → cita → atención → pago)
- [ ] Hardening de seguridad y privacidad
- [ ] Backups automatizados y guía de recuperación (ver DEPLOYMENT.md)
- [ ] Despliegue de producción
