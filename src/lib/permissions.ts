/**
 * Catálogo central de permisos.
 *
 * Cada permiso es una combinación de módulo + acción ("patients.create").
 * Los permisos se otorgan a los roles (role_permissions) y se validan SIEMPRE
 * en el backend (server actions, route handlers, servicios). El frontend solo
 * usa este catálogo para mostrar/ocultar acciones.
 */

export const MODULES = [
  "dashboard",
  "patients",
  "appointments",
  "clinical",
  "odontogram",
  "treatments",
  "prescriptions",
  "documents",
  "budgets",
  "billing",
  "cashier",
  "inventory",
  "suppliers",
  "professionals",
  "users",
  "roles",
  "reports",
  "settings",
  "audit",
  "reminders",
] as const;

export type Module = (typeof MODULES)[number];

export const ACTIONS = ["view", "create", "update", "delete", "manage"] as const;

export type Action = (typeof ACTIONS)[number];

export type PermissionKey = `${Module}.${Action}`;

export interface PermissionDefinition {
  module: Module;
  action: Action;
  description: string;
}

/** Todas las combinaciones módulo × acción (base para el seed). */
export const PERMISSION_CATALOG: PermissionDefinition[] = MODULES.flatMap((module) =>
  ACTIONS.map((action) => ({
    module,
    action,
    description: `${action}.${module}`,
  })),
);

export function permissionKey(module: Module, action: Action): PermissionKey {
  return `${module}.${action}`;
}

/** Usuario autenticado con sus permisos resueltos (lista de "module.action"). */
export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  clinicId: string;
  roles: { code: string; name: string }[];
  permissions: string[];
}

/** Verifica si el usuario tiene un permiso. "manage" concede todos los permisos del módulo. */
export function can(
  user: Pick<SessionUser, "permissions"> | null | undefined,
  module: Module,
  action: Action = "view",
): boolean {
  if (!user) return false;
  return (
    user.permissions.includes(permissionKey(module, "manage")) ||
    user.permissions.includes(permissionKey(module, action))
  );
}

/** Descripción en español de cada módulo (UI). */
export const MODULE_LABELS: Record<Module, string> = {
  dashboard: "Dashboard",
  patients: "Pacientes",
  appointments: "Citas / Agenda",
  clinical: "Historia clínica",
  odontogram: "Odontograma",
  treatments: "Tratamientos",
  prescriptions: "Recetas",
  documents: "Documentos",
  budgets: "Presupuestos",
  billing: "Cobros y pagos",
  cashier: "Caja",
  inventory: "Inventario",
  suppliers: "Proveedores",
  professionals: "Profesionales",
  users: "Usuarios",
  roles: "Roles y permisos",
  reports: "Reportes",
  settings: "Configuración",
  audit: "Auditoría",
  reminders: "Recordatorios",
};
