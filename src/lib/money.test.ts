import { describe, expect, it } from "vitest";

import {
  applyPayment,
  chargeStatus,
  fromCents,
  itemSubtotal,
  round2,
  toCents,
} from "@/lib/money";

describe("money: conversiones", () => {
  it("convierte a centavos sin errores de punto flotante", () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents("150.25")).toBe(15025);
    expect(toCents(0)).toBe(0);
  });

  it("convierte de centavos a decimal", () => {
    expect(fromCents(15025)).toBe(150.25);
  });

  it("redondea a 2 decimales", () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2("99.999")).toBe(100);
  });
});

describe("money: itemSubtotal", () => {
  it("calcula cantidad × precio unitario − descuento", () => {
    expect(itemSubtotal(3, 60, 10)).toBe(170);
  });

  it("nunca devuelve valores negativos", () => {
    expect(itemSubtotal(1, 50, 999)).toBe(0);
  });

  it("descarta cantidades no válidas", () => {
    expect(itemSubtotal(0, 50)).toBe(0);
    expect(itemSubtotal(-2, 50)).toBe(0);
  });
});

describe("money: applyPayment", () => {
  it("reduce el saldo", () => {
    expect(applyPayment(800, 300)).toBe(500);
    expect(applyPayment(500, 200)).toBe(300);
  });

  it("no permite saldo negativo", () => {
    expect(applyPayment(100, 250)).toBe(0);
  });

  it("rechaza pagos negativos", () => {
    expect(() => applyPayment(100, -5)).toThrow();
  });
});

describe("money: chargeStatus", () => {
  it("clasifica pendiente, parcial y pagado", () => {
    expect(chargeStatus(0, 800)).toBe("PENDING");
    expect(chargeStatus(300, 800)).toBe("PARTIALLY_PAID");
    expect(chargeStatus(800, 800)).toBe("PAID");
  });

  it("un pago mayor al total se considera pagado", () => {
    expect(chargeStatus(900, 800)).toBe("PAID");
  });
});
