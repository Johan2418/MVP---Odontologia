import "server-only";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { AppError } from "@/lib/errors";
import { audit, type AuditContext } from "@/lib/audit";
import type { CreateUserInput } from "@/server/validations/user.schema";

export async function listRoles() {
  return prisma.role.findMany({
    orderBy: { name: "asc" },
    include: {
      permissions: {
        select: { permission: { select: { id: true, module: true, action: true } } },
      },
    },
  });
}

export async function listProfessionals(clinicId: string) {
  return prisma.professional.findMany({
    where: { clinicId, active: true },
    orderBy: { firstName: "asc" },
  });
}

export async function createUser(
  clinicId: string,
  input: CreateUserInput,
  ctx: AuditContext,
): Promise<{ id: string }> {
  const email = input.email.toLowerCase().trim();
  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    throw new AppError("Ya existe un usuario con ese correo", { code: "EMAIL_IN_USE", status: 409 });
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        clinicId,
        email,
        fullName: input.fullName.trim(),
        passwordHash,
        active: input.active ?? true,
        roles: {
          create: input.roleIds.map((roleId) => ({ roleId })),
        },
      },
    });
    if (input.professionalId) {
      await tx.professional.update({
        where: { id: input.professionalId },
        data: { userId: created.id },
      });
    }
    return created;
  });

  await audit(ctx, {
    action: "user.create",
    entity: "User",
    entityId: user.id,
    after: { email, fullName: input.fullName, roleIds: input.roleIds },
  });

  return { id: user.id };
}

export async function setUserActive(
  clinicId: string,
  userId: string,
  active: boolean,
  ctx: AuditContext,
): Promise<void> {
  const user = await prisma.user.findFirst({ where: { id: userId, clinicId } });
  if (!user) throw new AppError("Usuario no encontrado", { code: "NOT_FOUND", status: 404 });

  await prisma.user.update({ where: { id: userId }, data: { active } });
  if (!active) {
    await prisma.session.updateMany({ where: { userId }, data: { revokedAt: new Date() } });
  }

  await audit(ctx, {
    action: active ? "user.activate" : "user.deactivate",
    entity: "User",
    entityId: userId,
    after: { active },
  });
}
