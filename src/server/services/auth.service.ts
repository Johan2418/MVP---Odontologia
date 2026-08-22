import "server-only";

import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  createSession,
  hashToken,
  SESSION_COOKIE,
  sessionTtlSeconds,
  signSessionJwt,
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { checkLoginRateLimit, recordLoginFailure } from "@/lib/rate-limit";
import { appUrl, sendEmail } from "@/lib/notifications";
import type { ChangePasswordInput, LoginInput, RequestResetInput, ResetPasswordInput } from "@/server/validations/auth.schema";

export interface LoginResult {
  user: { id: string; email: string; fullName: string; clinicId: string };
}

export async function login(
  input: LoginInput,
  meta: { ip?: string; userAgent?: string },
): Promise<LoginResult> {
  checkLoginRateLimit(input.email, meta.ip);

  const user = await prisma.user.findFirst({
    where: { email: input.email.toLowerCase().trim() },
    include: { roles: true },
  });

  // Mensaje genérico: no revelar si el correo existe.
  if (!user || !user.active || user.deletedAt) {
    recordLoginFailure(input.email, meta.ip);
    throw new AppError("Credenciales incorrectas", { code: "INVALID_CREDENTIALS", status: 401 });
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    recordLoginFailure(input.email, meta.ip);
    throw new AppError("Credenciales incorrectas", { code: "INVALID_CREDENTIALS", status: 401 });
  }

  const token = await createSession(user.id, meta.ip, meta.userAgent);
  const jwt = await signSessionJwt(token);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionTtlSeconds(),
  });

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  await audit(
    { clinicId: user.clinicId, userId: user.id, ip: meta.ip, userAgent: meta.userAgent },
    { action: "auth.login", entity: "User", entityId: user.id },
  );

  return {
    user: { id: user.id, email: user.email, fullName: user.fullName, clinicId: user.clinicId },
  };
}

export async function logout(meta: { ip?: string; userAgent?: string }): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    try {
      const { jwtVerify } = await import("jose");
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
      if (typeof payload.sid === "string") {
        const session = await prisma.session.findUnique({
          where: { tokenHash: hashToken(payload.sid) },
          include: { user: true },
        });
        if (session && !session.revokedAt) {
          await prisma.session.update({
            where: { id: session.id },
            data: { revokedAt: new Date() },
          });
          await audit(
            { clinicId: session.user.clinicId, userId: session.user.id, ip: meta.ip, userAgent: meta.userAgent },
            { action: "auth.logout", entity: "Session", entityId: session.id },
          );
        }
      }
    } catch {
      // Token inválido: simplemente se limpia la cookie.
    }
  }

  cookieStore.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("Usuario no encontrado", { code: "NOT_FOUND", status: 404 });

  const valid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!valid) throw new AppError("La contraseña actual es incorrecta", { code: "INVALID_CREDENTIALS", status: 401 });

  const newHash = await hashPassword(input.newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash: newHash, mustChangePassword: false } }),
    // Revocar todas las demás sesiones por seguridad
    prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await audit(
    { clinicId: user.clinicId, userId },
    { action: "auth.change_password", entity: "User", entityId: userId },
  );
}

/** Solicita recuperación de contraseña. Nunca revela si el correo existe. */
export async function requestPasswordReset(input: RequestResetInput): Promise<void> {
  const user = await prisma.user.findFirst({ where: { email: input.email.toLowerCase().trim() } });

  // Respuesta idéntica exista o no el usuario.
  if (!user || !user.active) return;

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashToken(token), expiresAt },
  });

  const link = `${appUrl()}/reset-password?token=${token}`;
  await sendEmail({
    to: user.email,
    subject: "Recuperación de contraseña — Sistema de Clínica",
    html: `<p>Hola ${user.fullName},</p><p>Para restablecer su contraseña ingrese al siguiente enlace (válido por 1 hora):</p><p><a href="${link}">${link}</a></p><p>Si usted no solicitó este cambio, ignore este correo.</p>`,
  });
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(input.token) },
    include: { user: true },
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError("El enlace de recuperación no es válido o ha expirado", {
      code: "INVALID_TOKEN",
      status: 400,
    });
  }

  const newHash = await hashPassword(input.newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: newHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.session.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await audit(
    { clinicId: record.user.clinicId, userId: record.userId },
    { action: "auth.reset_password", entity: "User", entityId: record.userId },
  );
}
