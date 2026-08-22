import { describe, expect, it } from "vitest";
import { createPrescriptionSchema } from "@/server/validations/document.schemas";
import { openCashRegisterSchema, createPaymentSchema } from "@/server/validations/finance.schemas";
import { createInventoryItemSchema, createMovementSchema } from "@/server/validations/inventory.schemas";

describe("Validaciones: Documentos & Recetas", () => {
  it("valida una receta médica correcta", () => {
    const valid = {
      patientId: "pat_123",
      professionalId: "prof_456",
      items: [
        {
          medicationName: "Amoxicilina 500mg",
          dose: "1 cápsula",
          frequency: "Cada 8h",
          duration: "7 días",
        },
      ],
    };
    const result = createPrescriptionSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("rechaza una receta sin medicamentos", () => {
    const invalid = {
      patientId: "pat_123",
      professionalId: "prof_456",
      items: [],
    };
    const result = createPrescriptionSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});

describe("Validaciones: Finanzas & Caja", () => {
  it("valida la apertura de caja con monto válido", () => {
    const result = openCashRegisterSchema.safeParse({ openingAmount: 50.0 });
    expect(result.success).toBe(true);
  });

  it("rechaza apertura con monto negativo", () => {
    const result = openCashRegisterSchema.safeParse({ openingAmount: -10 });
    expect(result.success).toBe(false);
  });

  it("valida el registro de pago", () => {
    const result = createPaymentSchema.safeParse({
      patientId: "pat_1",
      methodId: "meth_cash",
      amount: 120.5,
    });
    expect(result.success).toBe(true);
  });
});

describe("Validaciones: Inventario & Kardex", () => {
  it("valida creación de insumo", () => {
    const result = createInventoryItemSchema.safeParse({
      code: "RES-01",
      name: "Resina 3M A2",
      stock: 10,
      minStock: 3,
    });
    expect(result.success).toBe(true);
  });

  it("valida movimiento de entrada de kardex", () => {
    const result = createMovementSchema.safeParse({
      itemId: "item_123",
      type: "IN",
      quantity: 5,
      reason: "Compra de reposición",
    });
    expect(result.success).toBe(true);
  });

  it("rechaza movimiento con cantidad cero o negativa", () => {
    const result = createMovementSchema.safeParse({
      itemId: "item_123",
      type: "OUT",
      quantity: 0,
      reason: "Uso",
    });
    expect(result.success).toBe(false);
  });
});
