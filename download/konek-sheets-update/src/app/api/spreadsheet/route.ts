import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";

/** Ekstrak ID dokumen dan gid dari berbagai bentuk URL Google Sheets */
function parseSpreadsheetUrl(url: string): { docId: string; gid: string | null } | null {
  const pola = [
    /docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/,
    /docs\.google\.com\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)/,
  ];
  for (const p of pola) {
    const m = url.match(p);
    if (m) {
      const gidM = url.match(/[#&?]gid=([0-9]+)/);
      return { docId: m[1], gid: gidM ? gidM[1] : null };
    }
  }
  return null;
}

/** GET daftar tautan spreadsheet (semua pengguna yang login) */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const tahunParam = request.nextUrl.searchParams.get("tahun");
  const links = await db.spreadsheetLink.findMany({
    where:
      tahunParam && !isNaN(Number(tahunParam))
        ? { aktif: true, tahun: Number(tahunParam) }
        : { aktif: true },
    orderBy: [{ createdAt: "desc" }],
  });
  return NextResponse.json({ links });
}

interface SpreadsheetBody {
  judul?: string;
  url?: string;
  tahun?: number | string;
  kategori?: string;
  keterangan?: string;
}

/** POST tambah tautan spreadsheet baru — semua pengguna yang login boleh menambah */
export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  let body: SpreadsheetBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const judul = String(body.judul ?? "").trim();
  const url = String(body.url ?? "").trim();
  const kategori = ["SUSUT", "KINERJA", "LAPORAN", "LAINNYA"].includes(String(body.kategori))
    ? String(body.kategori)
    : "LAINNYA";
  const keterangan = String(body.keterangan ?? "").trim() || null;
  const tahunRaw = Number(body.tahun);
  const tahun = tahunRaw >= 2000 && tahunRaw <= 2100 ? Math.round(tahunRaw) : null;

  if (!judul || judul.length > 120) {
    return NextResponse.json({ error: "Judul wajib diisi (maksimal 120 karakter)." }, { status: 400 });
  }
  const hasil = parseSpreadsheetUrl(url);
  if (!hasil) {
    return NextResponse.json(
      {
        error:
          "URL bukan tautan Google Sheets yang valid. Contoh: https://docs.google.com/spreadsheets/d/xxxx/edit",
      },
      { status: 400 }
    );
  }

  const user = await db.user.findUnique({ where: { id: sesi.userId } });
  if (!user || !user.aktif) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  // Verifikasi akses: coba unduh sebagai xlsx (timeout 8 detik). Gagal = tautan mungkin privat,
  // tetapi tetap disimpan karena bisa saja dibagikan hanya via akun tertentu.
  let akses: "publik" | "privat" | "tidak_diketahui" = "tidak_diketahui";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const urlEkspor = `https://docs.google.com/spreadsheets/d/${hasil.docId}/export?format=xlsx`;
    const res = await fetch(urlEkspor, { signal: controller.signal, redirect: "follow" });
    clearTimeout(timer);
    if (res.ok) {
      const tipe = res.headers.get("content-type") ?? "";
      akses = tipe.includes("html") ? "privat" : "publik";
    } else {
      akses = "privat";
    }
  } catch {
    akses = "tidak_diketahui";
  }

  const link = await db.spreadsheetLink.create({
    data: {
      judul,
      url,
      docId: hasil.docId,
      gid: hasil.gid,
      tahun,
      kategori,
      keterangan,
      oleh: user.nama,
    },
  });
  return NextResponse.json({ link, akses });
}

/** DELETE hapus tautan (?id=) — ADMIN boleh semua, pengguna lain hanya miliknya sendiri */
export async function DELETE(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Parameter id wajib." }, { status: 400 });
  }
  const link = await db.spreadsheetLink.findUnique({ where: { id } });
  if (!link) {
    return NextResponse.json({ error: "Tautan tidak ditemukan." }, { status: 404 });
  }
  const user = await db.user.findUnique({ where: { id: sesi.userId } });
  if (sesi.role !== "ADMIN" && (!user || link.oleh !== user.nama)) {
    return NextResponse.json(
      { error: "Hanya admin atau pemilik tautan yang dapat menghapus." },
      { status: 403 }
    );
  }
  await db.spreadsheetLink.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
