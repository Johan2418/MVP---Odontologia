import { describe, expect, it } from "vitest";

import {
  hasConflict,
  intervalsOverlap,
  isInvalidInterval,
  isWithinSchedule,
  timeToMinutes,
} from "@/lib/appointment-utils";

const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 7, day, hour, minute, 0, 0); // agosto 2026

describe("appointment-utils: intervalos", () => {
  it("detecta solapamiento", () => {
    expect(intervalsOverlap({ start: at(10, 9, 0), end: at(10, 9, 30) }, { start: at(10, 9, 15), end: at(10, 9, 45) })).toBe(true);
    expect(intervalsOverlap({ start: at(10, 9, 0), end: at(10, 10, 0) }, { start: at(10, 9, 30), end: at(10, 10, 30) })).toBe(true);
    expect(intervalsOverlap({ start: at(10, 9, 30), end: at(10, 10, 0) }, { start: at(10, 9, 0), end: at(10, 9, 45) })).toBe(true);
  });

  it("no considera solapamiento si solo se tocan en el borde", () => {
    expect(intervalsOverlap({ start: at(10, 9, 0), end: at(10, 10, 0) }, { start: at(10, 10, 0), end: at(10, 11, 0) })).toBe(false);
  });

  it("detecta intervalos inválidos (fin <= inicio)", () => {
    expect(isInvalidInterval({ start: at(10, 10, 0), end: at(10, 9, 0) })).toBe(true);
    expect(isInvalidInterval({ start: at(10, 10, 0), end: at(10, 10, 0) })).toBe(true);
  });
});

describe("appointment-utils: conflictos", () => {
  it("detecta conflicto con citas existentes del profesional", () => {
    const existing = [{ start: at(10, 9, 0), end: at(10, 9, 30) }];
    expect(hasConflict({ start: at(10, 9, 15), end: at(10, 9, 45) }, existing)).toBe(true);
    expect(hasConflict({ start: at(10, 10, 0), end: at(10, 10, 30) }, existing)).toBe(false);
  });

  it("una cita con rango inválido siempre es conflicto", () => {
    expect(hasConflict({ start: at(10, 10, 0), end: at(10, 9, 0) }, [])).toBe(true);
  });
});

describe("appointment-utils: horario", () => {
  it("convierte HH:mm a minutos", () => {
    expect(timeToMinutes("08:00")).toBe(480);
    expect(timeToMinutes("17:30")).toBe(1050);
    expect(timeToMinutes("25:00")).toBeNull();
    expect(timeToMinutes("8am")).toBeNull();
  });

  it("valida que la cita esté dentro del horario laboral", () => {
    const schedule = { dayOfWeek: 1, startTime: "08:00", endTime: "17:00" };
    expect(isWithinSchedule({ start: at(10, 9, 0), end: at(10, 10, 0) }, schedule)).toBe(true); // lunes
    expect(isWithinSchedule({ start: at(10, 7, 0), end: at(10, 8, 0) }, schedule)).toBe(false);
    expect(isWithinSchedule({ start: at(10, 16, 30), end: at(10, 17, 30) }, schedule)).toBe(false);
    expect(isWithinSchedule({ start: at(11, 9, 0), end: at(11, 10, 0) }, schedule)).toBe(false); // martes ≠ lunes
  });
});
