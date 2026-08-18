/** Error de aplicación con código y estado HTTP. */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    options: { code?: string; status?: number; details?: Record<string, unknown> } = {},
  ) {
    super(message);
    this.name = "AppError";
    this.code = options.code ?? "APP_ERROR";
    this.status = options.status ?? 400;
    this.details = options.details;
  }
}

/** Resultado estándar de acciones de servidor. */
export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T; errors?: never }
  | { ok: false; message: string; errors?: Record<string, string[]> };

export function ok<T>(data?: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(message: string, errors?: Record<string, string[]>): ActionResult<never> {
  return { ok: false, message, errors };
}

/** Convierte cualquier error en un mensaje seguro para el usuario (sin stack traces). */
export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado. Intente nuevamente.";
}
