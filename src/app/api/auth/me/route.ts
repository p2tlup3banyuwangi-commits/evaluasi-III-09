import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) return NextResponse.json({ login: false, isAdmin: false, user: null });

  const user = await db.user.findUnique({ where: { id: sesi.userId } });
  if (!user || !user.aktif) {
    return NextResponse.json({ login: false, isAdmin: false, user: null });
  }
  return NextResponse.json({
    login: true,
    isAdmin: user.role === "ADMIN",
    user: { nama: user.nama, role: user.role, ulp: user.ulp, username: user.username },
  });
}
