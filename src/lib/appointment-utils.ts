/**
 * Lógica pura de disponibilidad de agenda.
 * Estas funciones no tocan la base de datos: reciben intervalos y devuelven
 * decisiones, lo que las hace fáciles de probar y de reutilizar en servicios.
 */

export interface TimeInterval {
  start: Date;
  end: Date;
}

export function isInvalidInterval(interval: TimeInterval): boolean {
  return interval.end <= interval.start;
}

/** Dos intervalos se solapan si comparten algún instante. */
export function intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Comprueba que una cita no choque con ninguna existente para el mismo profesional.
 * Las citas canceladas, reprogramadas o de no-asistencia no bloquean la agenda.
 */
export function hasConflict(
  candidate: TimeInterval,
  existing: TimeInterval[],
): boolean {
  if (isInvalidInterval(candidate)) return true;
  return existing.some((slot) => intervalsOverlap(candidate, slot));
}

/** Convierte "HH:mm" a minutos desde medianoche. Devuelve null si no es válido. */
export function timeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * Una cita es válida si ocurre dentro del horario laboral del profesional.
 * `dayOfWeek`: 0 = domingo ... 6 = sábado.
 */
export function isWithinSchedule(
  interval: TimeInterval,
  schedule: { dayOfWeek: number; startTime: string; endTime: string },
): boolean {
  if (isInvalidInterval(interval)) return false;
  if (interval.start.getDay() !== schedule.dayOfWeek) return false;

  const startMin = timeToMinutes(schedule.startTime);
  const endMin = timeToMinutes(schedule.endTime);
  if (startMin === null || endMin === null) return false;

  const startIn = interval.start.getHours() * 60 + interval.start.getMinutes();
  const endIn = interval.end.getHours() * 60 + interval.end.getMinutes();

  return startIn >= startMin && endIn <= endMin;
}
