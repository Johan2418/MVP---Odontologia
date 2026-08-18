/**
 * Aritmética monetaria. Los montos se trabajan como enteros en centavos para
 * evitar errores de punto flotante; la conversión a/desde Prisma Decimal ocurre
 * en los servicios (src/lib/money-converters dentro de los servicios cuando aplica).
 */

export type MoneyInput = number | string | { toString(): string };

export function toCents(value: MoneyInput): number {
  const num = typeof value === "number" ? value : Number(value.toString());
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

/** Redondea un número a 2 decimales (para asignar a campos Decimal). */
export function round2(value: MoneyInput): number {
  return fromCents(toCents(value));
}

/**
 * Calcula el subtotal de un ítem: cantidad × precio unitario − descuento.
 * Nunca devuelve valores negativos.
 */
export function itemSubtotal(
  quantity: number,
  unitPrice: MoneyInput,
  discount: MoneyInput = 0,
): number {
  const gross = toCents(unitPrice) * Math.max(0, Math.trunc(quantity || 0));
  const disc = toCents(discount);
  return fromCents(Math.max(0, gross - disc));
}

/**
 * Aplica un pago a un saldo: devuelve el nuevo saldo.
 * El pago no puede superar el saldo pendiente (el excedente se rechaza).
 */
export function applyPayment(balance: MoneyInput, payment: MoneyInput): number {
  const bal = toCents(balance);
  const pay = toCents(payment);
  if (pay < 0) throw new Error("El monto del pago no puede ser negativo");
  return fromCents(Math.max(0, bal - pay));
}

/**
 * Estado de un cargo según montos. `manage` concede el permiso total del módulo.
 */
export function chargeStatus(paid: MoneyInput, total: MoneyInput): "PENDING" | "PARTIALLY_PAID" | "PAID" {
  const p = toCents(paid);
  const t = toCents(total);
  if (p >= t && t > 0) return "PAID";
  if (p > 0) return "PARTIALLY_PAID";
  return "PENDING";
}

export function sumCents(values: MoneyInput[]): number {
  let total = 0;
  for (const value of values) total += toCents(value);
  return total;
}
