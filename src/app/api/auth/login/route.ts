import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  COOKIE_NAME,
  DEFAULT_ADMIN_PASSWORD,
  createToken,
  hashPassword,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body?.username ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }

    // Bootstrap: bila belum ada pengguna sama sekali, buat admin default
    const jumlahUser = await db.user.count();
    if (jumlahUser === 0) {
      await db.user.create({
        data: {
          username: "admin",
          passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
          nama: "Administrator",
          role: "ADMIN",
        },
      });
    }

    const user = await db.user.findUnique({ where: { username } });
    if (!user || !user.aktif) {
      return NextResponse.json(
        { error: "Username tidak ditemukan atau akun tidak aktif." },
        { status: 401 }
      );
    }
    const cocok = await import("@/lib/auth").then((m) => m.verifyPassword(password, user.passwordHash));
    if (!cocok) {
      return NextResponse.json({ error: "Password salah." }, { status: 401 });
    }

    const res = NextResponse.json({
      ok: true,
      user: { nama: user.nama, role: user.role, ulp: user.ulp, username: user.username },
    });
    res.cookies.set(COOKIE_NAME, createToken(user.id, user.role), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 hari
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
}
