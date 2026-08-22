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

## ✅ Fase 2 — Pacientes (completada)

- [x] Listado con búsqueda (nombre, cédula, teléfono, correo, historia), filtros,
      ordenamiento y paginación (server-side con searchParams)
- [x] Registro completo (datos personales, contacto, representante, ocupación...)
- [x] Perfil con pestañas: resumen, historia clínica (odontograma, citas, tratamientos,
      evoluciones, recetas, documentos, presupuestos, pagos, notas)
- [x] Antecedentes, alergias (alerta visual SEVERE), medicamentos, hábitos
- [x] Timeline unificada del paciente (citas, consultas, diagnósticos, tratamientos,
      evoluciones, pagos, recetas)
- [x] CRUD completo: crear, editar, soft-delete (con validación de citas futuras)
- [x] Server actions con auditoría y permisos (patients.create/update/delete/view)
- [x] Schema Zod con validación de duplicados por documento

## ✅ Fase 3 — Citas y agenda (completada)

- [x] Calendario día/semana/mes, filtros (odontólogo, especialidad, estado, consultorio)
- [x] Crear/editar/reprogramar/cancelar/confirmar/marcar llegada/iniciar/finalizar
- [x] Validación de doble reserva y disponibilidad (schedule_exceptions)
- [x] Historial de estados y reprogramaciones

## ✅ Fase 4 — Historia clínica (completada)

- [x] Consulta: motivo, síntomas, dolor, signos vitales
- [x] Odontograma visual interactivo (permanente/temporal, superficies, leyenda, historial)
- [x] Diagnósticos (catálogo + personalizados)
- [x] Evolución clínica con cierre y ediciones trazadas

## ✅ Fase 5 — Tratamientos (completada)

- [x] Catálogo de procedimientos (configurable)
- [x] Planes de tratamiento con estados y procedimientos por pieza

## ✅ Fase 6 — Documentación & Recetas (completada)

- [x] Recetas médicas con medicamentos dinámicos, dosis, presentación e instrucciones
- [x] Vista e impresión limpia de recetas médicas con formato membretado
- [x] Órdenes clínicas e interconsultas (radiografías, certificados, exámenes)
- [x] Consentimientos informados (registro, estado pendiente/firmado)

## ✅ Fase 7 — Finanzas & Caja Diaria (completada)

- [x] Módulo completo de Caja (`/caja`) con apertura y cierre/arqueo diario
- [x] Desglose de recaudación por métodos de pago y efectivo esperado
- [x] Registro de cobros y pagos con comprobante de caja correlativo (`REC-000001`)
- [x] Cargos asociados a tratamientos y saldo pendiente por paciente
- [x] Vista e impresión de recibo de caja

## ✅ Fase 8 — Inventario & Kardex (completada)

- [x] Catálogo de insumos/materiales odontológicos con código SKU, marca y categoría
- [x] Movimientos de Kardex (entradas, salidas, consumo clínico, ajustes manuales)
- [x] Alertas automáticas de stock mínimo, agotado y vencimiento próximo a 30 días
- [x] Gestión de proveedores y distribuidores dentales

## ✅ Fase 9 — Reportes & Estadísticas (completada)

- [x] Panel de métricas y KPIs (ingresos totales, citas atendidas, tasa de asistencia, nuevos pacientes)
- [x] Desglose de ingresos por método de pago
- [x] Procedimientos odontológicos más demandados
- [x] Filtros por rango de fechas (Hoy, Mes, Personalizado)
- [x] Exportación completa de reportes a formato CSV

## ⏳ Fase 10 — Calidad y despliegue

- [x] Tests unitarios y suites de validación (35 tests en Vitest)
- [x] TypeScript estricto sin errores (`tsc --noEmit`)
- [x] Pruebas E2E (flujo completo: login → paciente → cita → atención → pago) con Playwright
- [x] Hardening de seguridad y privacidad (security headers, rate limiting de login)
- [x] Backups automatizados y guía de recuperación (scripts/backup.sh, scripts/restore.sh,
      cron, ver DEPLOYMENT.md)
- [ ] Despliegue de producción (requiere servidor y credenciales de producción; ver DEPLOYMENT.md)
