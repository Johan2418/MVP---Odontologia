# Arquitectura — Dental Clinic Management System

## 1. Resumen

Aplicación web full-stack para administrar una clínica odontológica. Diseñada por fases
(ver IMPLEMENTATION_PLAN.md), con énfasis en: integridad de la información clínica,
seguridad/privacidad, trazabilidad (auditoría e historial) y facilidad de uso en
desktop y tablet dentro del consultorio.

## 2. Decisiones técnicas

| Área              | Decisión                                        | Justificación                                                                 |
| ----------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| Framework         | Next.js 16 (App Router)                         | Full-stack, SSR/Server Components, server actions, ampliamente soportado       |
| Lenguaje          | TypeScript strict                               | Tipado del modelo de datos y de la API; `strict: true`; sin `any` indiscriminado |
| Base de datos     | PostgreSQL 16                                   | Requisito del dominio; robusta, relacional, migraciones seguras                |
| ORM               | Prisma 7 (driver adapter pg)                    | Migraciones versionadas, typesafe, seed integrado                             |
| Autenticación     | Sesiones propias: JWT firmado (jose) + tabla `sessions` en BD | Control total del RBAC, revocación de sesiones, sin dependencias frágiles |
| Contraseñas       | bcryptjs (12 rondas)                            | Estándar seguro                                                                |
| Validación        | Zod 4 (esquemas compartidos frontend/backend)   | Una sola fuente de verdad para validación                                     |
| UI                | Tailwind CSS v4 + componentes propios + lucide-react | Sin dependencias de UI pesadas; sistema de diseño coherente y accesible  |
| Archivos          | Almacenamiento privado (storageKey, sin URL pública) | Los documentos clínicos nunca se sirven públicamente (Fase 6)              |
| Tests             | Vitest (unitarios)                              | Lógica de negocio pura: dinero, agenda, permisos                              |
| Notificaciones    | Proveedor desacoplado (log en dev / SMTP en prod) | Preparado para WhatsApp/SMS/correo sin acoplar el dominio                   |

> **Autenticación**: se eligió una sesión propia en lugar de NextAuth para tener control
> total sobre el RBAC por módulo, la revocación de sesiones y la persistencia en BD,
> sin las limitaciones del provider de credenciales. El token JWT solo transporta el
> `sid`; la autorización se resuelve siempre consultando la sesión y los permisos en BD.

## 3. Capas

```
┌─────────────────────────────────────────────┐
│  UI (React Server/Client Components)        │  src/app, src/components
│  • Servidor: renderiza datos, aplica can()  │
│  • Cliente: formularios (useActionState),   │
│    interacciones (toast, menús)             │
├─────────────────────────────────────────────┤
│  Server Actions + Route Handlers            │  src/server/actions
│  • Validan con zod                          │
│  • Autorizan con requirePermission()        │  ← enforcement real
│  • Delegan en servicios                     │
├─────────────────────────────────────────────┤
│  Servicios de negocio                       │  src/server/services
│  • Transacciones prisma.$transaction        │
│  • Auditoría en cada mutación importante    │
│  • Reglas del dominio (dinero, agenda)      │
├─────────────────────────────────────────────┤
│  Acceso a datos (Prisma 7)                  │  src/lib/prisma.ts
│  PostgreSQL 16                              │
└─────────────────────────────────────────────┘
```

Reglas clave:

- **El frontend nunca ejecuta reglas críticas**: los servicios validan todo.
- **Autorización en backend**: `requirePermission(module, action)` en cada server action
  y endpoint; los permisos se leen de la BD (rol → permisos) por request.
- **Transacciones** para operaciones multi-cambio (pago + asignación + saldo + auditoría).
- **Validación compartida**: esquemas zod en `src/server/validations`.

## 4. Estructura de carpetas

```
src/
  app/                    # Rutas (App Router)
  components/
    ui/                   # Primitivas de UI
    layout/               # Sidebar, topbar, headers
    auth/ admin/          # Formularios
  lib/                    # Infraestructura (auth, permisos, auditoría, utils)
  server/
    actions/              # Server actions (orquestación + autorización)
    services/             # Lógica de negocio
    validations/          # Schemas zod
  generated/prisma/       # Cliente generado (no versionado)
prisma/
  schema.prisma
  migrations/
  seed.ts
docs/
```

## 5. Modelo de datos

Ver [DATABASE.md](DATABASE.md). En resumen: ~50 entidades normalizadas con
`clinicId` como raíz de aislamiento (preparado para multi-clínica), enums de estado,
soft-delete donde corresponde e historial inmutables (odontograma, evoluciones, citas).

## 6. Módulos

| Módulo       | Estado (Fase) | Descripción                                              |
| ------------ | ------------- | -------------------------------------------------------- |
| Autenticación| ✅ Fase 1     | Login, logout, sesión persistente, cambio/recuperación   |
| RBAC         | ✅ Fase 1     | Roles, permisos por módulo, enforcement backend          |
| Dashboard    | ✅ Fase 1     | Resumen del día, accesos rápidos, indicadores base       |
| Configuración| ✅ Fase 1     | Datos de clínica, horarios, 9 catálogos administrables   |
| Usuarios     | ✅ Fase 1     | Creación de cuentas, roles, alta/baja                    |
| Auditoría    | ✅ Fase 1     | Bitácora de acciones importantes                         |
| Pacientes    | ✅ Fase 2     | CRUD, perfil con pestañas, antecedentes, alergias        |
| Agenda       | ✅ Fase 3     | Calendario día/semana/mes, estados, reprogramaciones     |
| Historia clínica | ✅ Fase 4 | Consultas, síntomas, diagnósticos, odontograma, evolución |
| Tratamientos | ✅ Fase 5     | Planes, procedimientos, catálogo                         |
| Documentación | ✅ Fase 6    | Recetas, órdenes, archivos, consentimientos              |
| Finanzas     | ✅ Fase 7     | Presupuestos, cargos, pagos, saldos, comprobantes, caja  |
| Inventario   | ✅ Fase 8     | Productos, movimientos/kardex, proveedores, alertas      |
| Reportes     | ✅ Fase 9     | Estadísticas, exportaciones                              |
| Calidad      | ⏳ Fase 10    | Pruebas E2E, hardening, despliegue                       |

## 7. Seguridad

- Contraseñas bcrypt; nunca en claro.
- Sesión: token aleatorio de 48 bytes hasheado (SHA-256) en BD; JWT HS256 (AUTH_SECRET)
  en cookie `HttpOnly`, `SameSite=Lax`, `Secure` en producción. Revocable por logout,
  cambio de contraseña o desactivación de usuario.
- Middleware: verificación stateless del JWT para gatear rutas; la autorización fina
  ocurre en servidor contra la BD.
- Permisos validados en server actions y servicios (nunca confiar en el frontend).
- Sanitización de entradas vía zod; mensajes de error sin stack traces.
- Auditoría inmutable de acciones importantes.
- Archivos clínicos: `storageKey` privado, sin URLs públicas (Fase 6).
- Rate limiting de login por IP y por correo (protección contra fuerza bruta).
- Security headers globales (HSTS, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy) y `poweredByHeader` deshabilitado.
- Preparado para cumplimiento normativo local (separación de permisos, trazabilidad,
  mínimo privilegio).

## 8. Flujo principal del sistema

1. Recepcionista inicia sesión (credenciales → sesión → RBAC).
2. Registra paciente (número de historia auto-generado).
3. Agenda cita (validación de conflicto y disponibilidad).
4. Paciente llega → recepción marca "llegó".
5. Odontólogo registra consulta: síntomas, dolor, signos, odontograma, diagnóstico.
6. Crea plan de tratamiento con procedimientos; genera presupuesto.
7. Paciente acepta → cargos → pagos parciales → saldo.
8. Evolución clínica por atención; historial cronológico completo.
9. Reportes y auditoría disponibles según permisos.

## 9. Integraciones futuras (arquitectura preparada, no implementadas)

- WhatsApp Business / SMS / correo → interfaz `NotificationProvider` (src/lib/notifications.ts).
- Firma electrónica → campo `signatureStorageKey` en consentimientos.
- Facturación electrónica → módulo financiero interno desacoplado.
- Portal del paciente → API y permisos pensados para exposiciones controladas.
- Multiclínica → `clinicId` en todas las entidades de negocio.

## 10. Rendimiento

- Dashboard y listados con `select` acotado; paginación planificada en listados grandes.
- Índices compuestos en las consultas frecuentes (appointments por profesional/fecha,
  patients por nombre/documento, etc.).
- `React cache()` para evitar lecturas duplicadas por request.
- Nunca se cargan historiales completos al iniciar sesión.
