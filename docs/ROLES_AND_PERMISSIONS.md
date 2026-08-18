# Roles y Permisos — Dental Clinic Management System

## Modelo

- **Permiso** = `module.action` (p. ej. `patients.create`, `billing.view`).
  Módulos: dashboard, patients, appointments, clinical, odontogram, treatments,
  prescriptions, documents, budgets, billing, cashier, inventory, suppliers,
  professionals, users, roles, reports, settings, audit, reminders.
  Acciones: `view`, `create`, `update`, `delete`, `manage`.
  `manage` sobre un módulo concede todas las acciones de ese módulo.
- **Rol** = conjunto de permisos (`role_permissions`).
- **Usuario** = uno o varios roles (`user_roles`). Los permisos efectivos son la unión.

## Roles del sistema (seed)

| Rol (código)          | Permisos clave                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `ADMIN`               | Todos los permisos (todos los módulos).                                                           |
| `ODONTOLOGIST`        | Pacientes (ver/actualizar), agenda (ver/crear/actualizar), historia clínica, odontograma,          |
|                       | tratamientos, recetas, documentos (ver/crear), presupuestos (ver/crear), cobros (ver), reportes (ver). |
| `RECEPTIONIST`        | Pacientes (ver/crear/actualizar), citas (completas), historia clínica (ver), presupuestos,         |
|                       | cobros y caja (ver/crear), inventario (ver), reportes (ver), recordatorios.                        |
| `ASSISTANT`           | Dashboard, pacientes (ver), agenda (ver), historia clínica (ver), inventario (ver/actualizar),     |
|                       | documentos (ver/crear). Configurable según la clínica.                                             |

## Principios

1. **Enforcement en backend**: toda mutación pasa por una server action o servicio que
   llama `requirePermission(module, action)` (src/lib/auth.ts). El frontend solo oculta
   acciones con `can()` (mejora de UX, nunca es la barrera de seguridad).
2. **Mínimo privilegio**: la recepcionista no modifica información clínica; el odontólogo
   no gestiona usuarios ni configuración; solo ADMIN administra cuentas y permisos.
3. **Separación de datos**: clínica (consulta/registro) vs administrativa (cobros, saldos)
   vs interna (notas internas, auditoría) — cada capa con permisos distintos.
4. **Auditoría**: las acciones sensibles quedan en `audit_logs` (no editable).

## Cómo agregar un permiso

1. Agregar el módulo/acción al catálogo en `src/lib/permissions.ts`.
2. Ejecutar el seed (o un script) para insertar el permiso y asignarlo a roles.
3. Usar `requirePermission("modulo", "accion")` en la server action/servicio.

## Validación en las páginas

Las páginas llaman `requirePermission(...)` al renderizar (redirige a /login o lanza
403). Los componentes de UI consultan `can(user, module, action)`.

## Notas

- Los roles del sistema (`isSystem: true`) no deberían editarse; crear roles
  personalizados por clínica es compatible con el modelo.
- El catálogo de permisos incluye `manage` para que un rol personalizado pueda tener
  control total de un módulo sin ser ADMIN global.
