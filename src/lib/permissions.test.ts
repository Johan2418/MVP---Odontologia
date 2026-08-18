import { describe, expect, it } from "vitest";

import { can, PERMISSION_CATALOG, permissionKey, type SessionUser } from "@/lib/permissions";

function userWith(permissions: string[]): Pick<SessionUser, "permissions"> {
  return { permissions };
}

describe("permissions", () => {
  it("el catálogo cubre todos los módulos y acciones", () => {
    expect(PERMISSION_CATALOG.length).toBe(20 * 5);
    expect(new Set(PERMISSION_CATALOG.map((p) => permissionKey(p.module, p.action))).size).toBe(100);
  });

  it("niega acceso sin usuario", () => {
    expect(can(null, "patients")).toBe(false);
    expect(can(undefined, "patients")).toBe(false);
  });

  it("concede acceso con el permiso exacto", () => {
    expect(can(userWith(["patients.create"]), "patients", "create")).toBe(true);
    expect(can(userWith(["patients.create"]), "patients", "update")).toBe(false);
  });

  it("manage concede todas las acciones del módulo", () => {
    const admin = userWith(["patients.manage"]);
    expect(can(admin, "patients", "view")).toBe(true);
    expect(can(admin, "patients", "delete")).toBe(true);
    expect(can(admin, "appointments")).toBe(false);
  });

  it("no permite acceder a módulos sin permiso", () => {
    expect(can(userWith(["patients.view"]), "billing")).toBe(false);
  });
});
