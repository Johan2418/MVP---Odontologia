import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkRateLimit,
  clearRateLimits,
  recordRateLimitHit,
} from "@/lib/rate-limit";

describe("rate-limit: ventana deslizante", () => {
  beforeEach(() => {
    clearRateLimits();
  });

  it("permite accesos por debajo del máximo", () => {
    recordRateLimitHit("k");
    recordRateLimitHit("k");
    expect(() => checkRateLimit("k", 3, 60_000)).not.toThrow();
  });

  it("bloquea al alcanzar el máximo", () => {
    recordRateLimitHit("k");
    recordRateLimitHit("k");
    recordRateLimitHit("k");
    expect(() => checkRateLimit("k", 3, 60_000)).toThrow();
  });

  it("aísla claves distintas", () => {
    recordRateLimitHit("a");
    recordRateLimitHit("a");
    recordRateLimitHit("a");
    expect(() => checkRateLimit("a", 3, 60_000)).toThrow();
    expect(() => checkRateLimit("b", 3, 60_000)).not.toThrow();
  });

  it("expira los intentos fuera de la ventana", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      recordRateLimitHit("k");
      vi.setSystemTime(new Date("2026-01-01T00:01:00Z"));
      expect(() => checkRateLimit("k", 1, 60_000)).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});
