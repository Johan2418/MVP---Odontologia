import { AppError } from "@/lib/errors";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_BY_IP = 20;
const LOGIN_MAX_BY_EMAIL = 5;

const buckets = new Map<string, number[]>();

function now(): number {
  return Date.now();
}

function prune(key: string, windowMs: number): number {
  const timestamps = buckets.get(key);
  if (!timestamps) return 0;
  const cutoff = now() - windowMs;
  const kept = timestamps.filter((t) => t > cutoff);
  if (kept.length === 0) {
    buckets.delete(key);
  } else {
    buckets.set(key, kept);
  }
  return kept.length;
}

export function checkRateLimit(key: string, max: number, windowMs: number): void {
  const count = prune(key, windowMs);
  if (count >= max) {
    throw new AppError("Demasiados intentos. Intente nuevamente en unos minutos.", {
      code: "RATE_LIMITED",
      status: 429,
    });
  }
}

export function recordRateLimitHit(key: string): void {
  const timestamps = buckets.get(key) ?? [];
  timestamps.push(now());
  buckets.set(key, timestamps);
}

export function checkLoginRateLimit(email: string, ip?: string): void {
  const ipKey = `login:ip:${ip ?? "unknown"}`;
  const emailKey = `login:email:${email.toLowerCase().trim()}`;
  checkRateLimit(ipKey, LOGIN_MAX_BY_IP, LOGIN_WINDOW_MS);
  checkRateLimit(emailKey, LOGIN_MAX_BY_EMAIL, LOGIN_WINDOW_MS);
}

export function recordLoginFailure(email: string, ip?: string): void {
  const ipKey = `login:ip:${ip ?? "unknown"}`;
  const emailKey = `login:email:${email.toLowerCase().trim()}`;
  recordRateLimitHit(ipKey);
  recordRateLimitHit(emailKey);
}

export function clearRateLimits(): void {
  buckets.clear();
}
