import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";

/** Status koneksi database (untuk indikator di UI) */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  let terhubung = false;
  try {
    await db.$queryRaw`SELECT 1`;
    terhubung = true;
  } catch {
    terhubung = false;
  }
  const url = process.env.DATABASE_URL || "";
  const m = url.match(/@([a-zA-Z0-9._-]+):(\d+)/);
  const host = m?.[1] ?? "";
  const port = m?.[2] ?? "";

  return NextResponse.json({
    terhubung,
    provider: url.startsWith("postgresql://") || url.startsWith("postgres://") ? "postgresql" : "sqlite",
    // host hanya ditampilkan untuk admin (keamanan)
    host: sesi?.role === "ADMIN" ? `${host}:${port}` : undefined,
    supabase: /supabase\.(co|com|net)/i.test(host),
  });
}
