# Dental Clinic Management System

Sistema integral de gestión para clínica odontológica: pacientes, agenda, historia clínica,
odontograma, tratamientos, recetas, documentos, presupuestos, cobros, pagos, inventario,
reportes, auditoría y configuración.

> Estado: **Fase 1 completada** (fundamentos: arquitectura, base de datos, autenticación,
> roles y permisos, layout, configuración inicial, dashboard). Las fases siguientes se
> desarrollan por módulos — ver [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

## Requisitos

- Node.js ≥ 20.19 (recomendado 22.x)
- PostgreSQL 15+ (o Docker)
- npm (o pnpm/yarn/bun)

## Instalación

```bash
# 1. Clonar / copiar el proyecto e instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
#   Editar .env con los valores reales (especialmente DATABASE_URL y AUTH_SECRET)

# 3. Levantar la base de datos (con Docker)
docker compose up -d db

# 4. Aplicar migraciones y generar el cliente Prisma
npx prisma migrate deploy

# 5. (Opcional) Cargar datos de demostración
npx prisma db seed
```

## Ejecución

```bash
npm run dev          # desarrollo en http://localhost:3000
npm run build        # build de producción
npm start            # servidor de producción
```

## Usuarios de demostración (seed)

Contraseña para todos: `Clinica123!`

| Usuario                  | Rol                 |
| ------------------------ | ------------------- |
| admin@clinica.test       | Administrador       |
| recepcion@clinica.test   | Recepcionista       |
| odonto1@clinica.test     | Odontólogo          |
| odonto2@clinica.test     | Odontólogo          |

## Comandos útiles

```bash
npm run lint           # ESLint
npm run typecheck      # TypeScript strict
npm test               # Tests unitarios (Vitest)
npm run db:migrate     # Crear/aplicar migraciones en desarrollo
npm run db:seed        # Datos de demostración
```

## Estructura

```
prisma/
  schema.prisma        # Modelo de datos completo
  migrations/          # Migraciones SQL versionadas
  seed.ts              # Datos de demostración
src/
  app/                 # Rutas y páginas (App Router)
    (auth)/            # Login, recuperación de contraseña
    (dashboard)/       # Módulos autenticados (layout con sidebar)
    api/               # Route handlers
  components/
    ui/                # Primitivas (button, card, table, badge, toast...)
    layout/            # Sidebar, topbar, page-header
    auth/ admin/       # Formularios específicos
  lib/                 # auth, permisos, auditoría, utils, dinero, agenda
  server/
    actions/           # Server actions (validación + autorización)
    services/          # Lógica de negocio (backend enforcement)
    validations/       # Schemas zod compartidos
  generated/prisma/    # Cliente Prisma generado (no versionado)
```

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Base de datos](docs/DATABASE.md)
- [Roles y permisos](docs/ROLES_AND_PERMISSIONS.md)
- [Flujo clínico](docs/CLINICAL_WORKFLOW.md)
- [Despliegue y backups](docs/DEPLOYMENT.md)
- [Plan de implementación por fases](docs/IMPLEMENTATION_PLAN.md)

## Seguridad

- Contraseñas con bcrypt (12 rondas)
- Sesiones persistentes en BD con token firmado (JWT HS256) en cookie HttpOnly
- Validación de permisos **en el backend** (server actions y servicios), nunca solo en UI
- Auditoría de acciones importantes (no editable desde la interfaz)
- Archivos clínicos planificados para almacenamiento privado (no público)
- Separación entre datos clínicos, administrativos y financieros
