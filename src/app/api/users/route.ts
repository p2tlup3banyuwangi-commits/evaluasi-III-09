import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest, hashPassword } from "@/lib/auth";

/** GET daftar pengguna (admin only) */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (sesi?.role !== "ADMIN") {
    return NextResponse.json({ error: "Hanya admin yang dapat melihat pengguna." }, { status: 401 });
  }
  const users = await db.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      username: true,
      nama: true,
      role: true,
      ulp: true,
      aktif: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ users });
}

interface BuatUserBody {
  username?: string;
  password?: string;
  nama?: string;
  role?: string;
  ulp?: string;
}

/** POST buat pengguna baru (admin only) — biasanya user ULP */
export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (sesi?.role !== "ADMIN") {
    return NextResponse.json({ error: "Hanya admin yang dapat membuat pengguna." }, { status: 401 });
  }
  let body: BuatUserBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const username = String(body.username ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const nama = String(body.nama ?? "").trim();
  const role = body.role === "ADMIN" || body.role === "UP3" ? body.role : "ULP";
  const ulp = String(body.ulp ?? "").trim() || null;

  if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
    return NextResponse.json(
      { error: "Username 3-24 karakter, hanya huruf kecil, angka, titik, garis bawah atau strip." },
      { status: 400 }
    );
  }
  if (password.length < 5) {
    return NextResponse.json({ error: "Password minimal 5 karakter." }, { status: 400 });
  }
  if (!nama) {
    return NextResponse.json({ error: "Nama lengkap wajib diisi." }, { status: 400 });
  }
  if (role !== "ADMIN" && !ulp) {
    return NextResponse.json(
      { error: `Nama unit wajib diisi untuk pengguna ${role}.` },
      { status: 400 }
    );
  }

  const sudahAda = await db.user.findUnique({ where: { username } });
  if (sudahAda) {
    return NextResponse.json({ error: `Username "${username}" sudah dipakai.` }, { status: 409 });
  }

  const user = await db.user.create({
    data: { username, passwordHash: hashPassword(password), nama, role, ulp },
    select: { id: true, username: true, nama: true, role: true, ulp: true, aktif: true, createdAt: true },
  });
  return NextResponse.json({ ok: true, user });
}
