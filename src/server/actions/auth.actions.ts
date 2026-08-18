"use server";

import { redirect } from "next/navigation";

import { changePassword, login, logout, requestPasswordReset, resetPassword } from "@/server/services/auth.service";
import { getRequestMeta } from "@/lib/auth";
import { AppError, fail, ok, toUserMessage, type ActionResult } from "@/lib/errors";
import {
  changePasswordSchema,
  loginSchema,
  requestResetSchema,
  resetPasswordSchema,
} from "@/server/validations/auth.schema";

export async function loginAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return fail("Revise los datos ingresados", parsed.success ? undefined : zodErrors(parsed.error));
  }

  try {
    await login(parsed.data, await getRequestMeta());
  } catch (error) {
    return fail(toUserMessage(error));
  }

  // El cliente navega con router.push() (más fiable que redirect() en dev).
  return ok(undefined, "Sesión iniciada");
}

export async function changePasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return fail("Revise los datos ingresados", zodErrors(parsed.error));
  }

  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  if (!user) redirect("/login");

  try {
    await changePassword(user.id, parsed.data);
    return ok(undefined, "Contraseña actualizada correctamente");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

export async function requestResetAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = requestResetSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return fail("Revise el correo ingresado", zodErrors(parsed.error));
  }
  try {
    await requestPasswordReset(parsed.data);
    // Respuesta idéntica exista o no la cuenta.
    return ok(undefined, "Si el correo está registrado, recibirá un enlace para restablecer la contraseña.");
  } catch (error) {
    if (error instanceof AppError) return fail(error.message);
    return ok(undefined, "Si el correo está registrado, recibirá un enlace para restablecer la contraseña.");
  }
}

export async function resetPasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return fail("Revise los datos ingresados", zodErrors(parsed.error));
  }
  try {
    await resetPassword(parsed.data);
    return ok(undefined, "Contraseña restablecida. Ya puede iniciar sesión.");
  } catch (error) {
    return fail(toUserMessage(error));
  }
}

/** Extrae errores de zod a un mapa campo → mensajes. */
function zodErrors(error: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

// Re-export para uso en componentes
export { logout };
