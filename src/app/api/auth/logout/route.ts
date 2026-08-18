import { NextResponse } from "next/server";

import { logout } from "@/server/services/auth.service";

export async function POST() {
  try {
    await logout(await requestMeta());
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, message: "No se pudo cerrar la sesión" }, { status: 500 });
  }
}

async function requestMeta() {
  const { headers } = await import("next/headers");
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return {
    ip: fwd ? fwd.split(",")[0].trim() : undefined,
    userAgent: h.get("user-agent") ?? undefined,
  };
}
