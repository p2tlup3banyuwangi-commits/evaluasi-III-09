import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest, hashPassword } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

interface UbahUserBody {
  nama?: string;
  ulp?: string | null;
  aktif?: boolean;
  password?: string;
}

/** PATCH ubah pengguna: nama, ULP, aktif, atau reset password (admin only) */
export async function PATCH(request: NextRequest, ctx: Ctx) {
  const sesi = getSesiRequest(request);
  if (sesi?.role !== "ADMIN") {
    return NextResponse.json({ error: "Hanya admin yang dapat mengubah pengguna." }, { status: 401 });
  }
  const { id } = await ctx.params;
  let body: UbahUserBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { id } });
  if (!user) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });

  const data: Record<string, unknown> = {};
  if (body.nama !== undefined) {
    const nama = String(body.nama).trim();
    if (!nama) return NextResponse.json({ error: "Nama tidak boleh kosong." }, { status: 400 });
    data.nama = nama;
  }
  if (body.ulp !== undefined) data.ulp = String(body.ulp ?? "").trim() || null;
  if (body.aktif !== undefined) {
    // admin tidak boleh menonaktifkan dirinya sendiri
    if (user.id === sesi.userId && body.aktif === false) {
      return NextResponse.json({ error: "Anda tidak dapat menonaktifkan akun sendiri." }, { status: 400 });
    }
    data.aktif = Boolean(body.aktif);
  }
  if (body.password !== undefined && body.password !== "") {
    if (String(body.password).length < 5) {
      return NextResponse.json({ error: "Password minimal 5 karakter." }, { status: 400 });
    }
    data.passwordHash = hashPassword(String(body.password));
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });
  }

  const hasil = await db.user.update({
    where: { id },
    data,
    select: { id: true, username: true, nama: true, role: true, ulp: true, aktif: true },
  });
  return NextResponse.json({ ok: true, user: hasil });
}

/** DELETE hapus pengguna (admin only) — tidak boleh diri sendiri / admin terakhir */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  const sesi = getSesiRequest(request);
  if (sesi?.role !== "ADMIN") {
    return NextResponse.json({ error: "Hanya admin yang dapat menghapus pengguna." }, { status: 401 });
  }
  const { id } = await ctx.params;
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });

  if (user.id === sesi.userId) {
    return NextResponse.json({ error: "Anda tidak dapat menghapus akun sendiri." }, { status: 400 });
  }
  if (user.role === "ADMIN") {
    const adminLain = await db.user.count({ where: { role: "ADMIN", aktif: true, id: { not: user.id } } });
    if (adminLain === 0) {
      return NextResponse.json({ error: "Minimal harus ada satu admin aktif." }, { status: 400 });
    }
  }
  await db.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
