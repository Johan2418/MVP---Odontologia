import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { can, type Action, type Module, type SessionUser } from "@/lib/permissions";

export const SESSION_COOKIE = "dental_session";

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new AppError("AUTH_SECRET no está configurado", { code: "CONFIG_ERROR", status: 500 });
  return new TextEncoder().encode(secret);
}

function sessionTtlHours(): number {
  const ttl = Number(process.env.SESSION_TTL_HOURS ?? 12);
  return Number.isFinite(ttl) && ttl > 0 ? ttl : 12;
}

export function sessionTtlSeconds(): number {
  return sessionTtlHours() * 3600;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Crea una sesión persistente y devuelve el token en claro (única vez). */
export async function createSession(userId: string, ip?: string, userAgent?: string): Promise<string> {
  const token = randomBytes(48).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionTtlSeconds() * 1000);
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt, ip, userAgent },
  });
  return token;
}

/** Firma el JWT de sesión (contiene solo el sid; la autorización se valida en BD). */
export async function signSessionJwt(sid: string): Promise<string> {
  return new SignJWT({ sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${sessionTtlSeconds()}s`)
    .sign(getSecret());
}

async function verifySessionJwt(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    return typeof payload.sid === "string" ? payload.sid : null;
  } catch {
    return null;
  }
}

/**
 * Resuelve el usuario autenticado con sus roles y permisos.
 * Se valida contra la BD (sesión vigente, no revocada, usuario activo).
 * Resultado cacheado por request.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const sid = await verifySessionJwt(token);
  if (!sid) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(sid) },
    include: {
      user: {
        include: {
          roles: {
            include: {
              role: { include: { permissions: { include: { permission: true } } } },
            },
          },
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  const { user } = session;
  if (!user.active || user.deletedAt) return null;

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    clinicId: user.clinicId,
    roles: user.roles.map((ur) => ({ code: ur.role.code, name: ur.role.name })),
    permissions: Array.from(
      new Set(user.roles.flatMap((ur) => ur.role.permissions.map((rp) => `${rp.permission.module}.${rp.permission.action}`))),
    ),
  };
});

/** Exige sesión activa; redirige a /login si no la hay. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Exige sesión activa + permiso; lanza AppError 403 si no autorizado. */
export async function requirePermission(
  module: Module,
  action: Action = "view",
): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user, module, action)) {
    throw new AppError(`No tiene permiso para ${action} en ${module}`, {
      code: "FORBIDDEN",
      status: 403,
    });
  }
  return user;
}

export async function getRequestMeta(): Promise<{ ip?: string; userAgent?: string }> {
  const headers = await import("next/headers");
  const h = await headers.headers();
  const fwd = h.get("x-forwarded-for");
  return {
    ip: fwd ? fwd.split(",")[0].trim() : undefined,
    userAgent: h.get("user-agent") ?? undefined,
  };
}
