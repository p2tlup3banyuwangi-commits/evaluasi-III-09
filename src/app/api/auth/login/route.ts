import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  COOKIE_NAME,
  DEFAULT_ADMIN_PASSWORD,
  IS_PROD,
  createToken,
  hashPassword,
  kunciSesiAman,
  verifyPassword,
} from "@/lib/auth";

// ---------- Pembatas percobaan login (per IP + username) ----------
// Disimpan di memori instance: cukup untuk menahan tebak-password sederhana.
// Untuk perlindungan penuh di serverless, pakai penyimpanan bersama (mis. Upstash).
const MAKS_GAGAL = 8;
const JENDELA_MS = 15 * 60 * 1000;
const percobaan = new Map<string, { jumlah: number; mulai: number }>();

function kunciPercobaan(request: NextRequest, username: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "tidak-diketahui";
  return `${ip}|${username}`;
}

function sudahTerkunci(kunci: string): boolean {
  const p = percobaan.get(kunci);
  if (!p) return false;
  if (Date.now() - p.mulai > JENDELA_MS) {
    percobaan.delete(kunci);
    return false;
  }
  return p.jumlah >= MAKS_GAGAL;
}

function catatGagal(kunci: string) {
  const sekarang = Date.now();
  const p = percobaan.get(kunci);
  if (!p || sekarang - p.mulai > JENDELA_MS) {
    percobaan.set(kunci, { jumlah: 1, mulai: sekarang });
  } else {
    p.jumlah += 1;
  }
  // jaga ukuran map agar tidak membengkak
  if (percobaan.size > 5000) {
    for (const [k, v] of percobaan) {
      if (sekarang - v.mulai > JENDELA_MS) percobaan.delete(k);
    }
  }
}

// Hash tiruan untuk menyamakan waktu respons saat username tidak ada
const HASH_TIRUAN = hashPassword("tidak-dipakai-untuk-login");
const PESAN_GAGAL = "Username atau password salah.";

export async function POST(request: NextRequest) {
  try {
    if (!kunciSesiAman()) {
      return NextResponse.json(
        {
          error:
            "Server belum dikonfigurasi dengan aman: isi env ADMIN_SECRET (acak, min. 32 karakter) lalu deploy ulang.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const username = String(body?.username ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }
    if (username.length > 64 || password.length > 200) {
      return NextResponse.json({ error: PESAN_GAGAL }, { status: 401 });
    }

    const kunci = kunciPercobaan(request, username);
    if (sudahTerkunci(kunci)) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit." },
        { status: 429 }
      );
    }

    // Bootstrap: bila belum ada pengguna sama sekali, buat admin awal.
    // Di produksi hanya jalan bila ADMIN_PASSWORD diisi di env.
    const jumlahUser = await db.user.count();
    if (jumlahUser === 0) {
      if (!DEFAULT_ADMIN_PASSWORD) {
        return NextResponse.json(
          { error: "Belum ada pengguna. Isi env ADMIN_PASSWORD untuk membuat admin awal." },
          { status: 503 }
        );
      }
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
    // Selalu hitung hash agar waktu respons tidak membocorkan keberadaan username
    const cocok = verifyPassword(password, user?.passwordHash ?? HASH_TIRUAN);
    if (!user || !user.aktif || !cocok) {
      catatGagal(kunci);
      return NextResponse.json({ error: PESAN_GAGAL }, { status: 401 });
    }

    percobaan.delete(kunci);
    const res = NextResponse.json({
      ok: true,
      user: { nama: user.nama, role: user.role, ulp: user.ulp, username: user.username },
    });
    res.cookies.set(COOKIE_NAME, createToken(user.id, user.role), {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 hari
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
}
