/** Build the 7 days of a week containing a reference date (Monday start). */
export function getWeekDays(ref: Date): Date[] {
  const d = new Date(ref);
  const day = d.getDay(); // 0=Sun
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, i) => {
    const dd = new Date(monday);
    dd.setDate(monday.getDate() + i);
    return dd;
  });
}

/** Format a date as "YYYY-MM-DD". */
export function toDateKey(d: Date): string {
  return d.toISOString().split("T")[0];
}

/** Format a time as "HH:mm". */
export function formatTime(d: Date): string {
  return d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Short day name in Spanish. */
export function dayName(d: Date): string {
  const names = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  return names[d.getDay()];
}

/** Short month + day. e.g. "21 Ago" */
export function shortDate(d: Date): string {
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

/** Full date in Spanish. e.g. "21 de agosto de 2026" */
export function fullDate(d: Date): string {
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

/** Is same day? */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Is today? */
export function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}

/** Get hours range for calendar grid (e.g., 7:00 to 20:00). */
export function getHoursRange(start = 7, end = 20): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/** Map appointment status to a readable label and color. */
export const STATUS_CONFIG: Record<string, { label: string; tone: "slate" | "blue" | "teal" | "green" | "amber" | "red" | "purple" | "cyan" }> = {
  SCHEDULED: { label: "Programada", tone: "blue" },
  PENDING_CONFIRMATION: { label: "Pendiente", tone: "amber" },
  CONFIRMED: { label: "Confirmada", tone: "teal" },
  PATIENT_ARRIVED: { label: "Llegó", tone: "cyan" },
  IN_PROGRESS: { label: "En atención", tone: "purple" },
  COMPLETED: { label: "Completada", tone: "green" },
  CANCELLED_BY_PATIENT: { label: "Cancelada (pac.)", tone: "red" },
  CANCELLED_BY_CLINIC: { label: "Cancelada (clín.)", tone: "slate" },
  RESCHEDULED: { label: "Reprogramada", tone: "slate" },
  NO_SHOW: { label: "No asistió", tone: "amber" },
};

/** Allowed status transitions. */
export const VALID_TRANSITIONS: Record<string, string[]> = {
  SCHEDULED: ["CONFIRMED", "CANCELLED_BY_CLINIC", "RESCHEDULED"],
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED"],
  CONFIRMED: ["PATIENT_ARRIVED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_CLINIC", "RESCHEDULED", "NO_SHOW"],
  PATIENT_ARRIVED: ["IN_PROGRESS", "CANCELLED_BY_CLINIC", "RESCHEDULED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED_BY_CLINIC"],
  COMPLETED: [],
  CANCELLED_BY_PATIENT: ["RESCHEDULED"],
  CANCELLED_BY_CLINIC: ["RESCHEDULED"],
  RESCHEDULED: [],
  NO_SHOW: ["RESCHEDULED"],
};

/** Label for each possible action. */
export const ACTION_LABELS: Record<string, string> = {
  CONFIRMED: "Confirmar",
  PATIENT_ARRIVED: "Marcar llegada",
  IN_PROGRESS: "Iniciar atención",
  COMPLETED: "Finalizar",
  CANCELLED_BY_PATIENT: "Cancelar (pac.)",
  CANCELLED_BY_CLINIC: "Cancelar (clín.)",
  NO_SHOW: "No asistió",
  RESCHEDULED: "Reprogramar",
};
