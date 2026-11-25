import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { ParsedRow } from "@/lib/parse-iii09";

export async function GET() {
  const laporan = await db.laporan.findMany({
    orderBy: [{ tahun: "desc" }, { bulan: "desc" }, { uploadedAt: "desc" }],
    include: { baris: { orderBy: { urutan: "asc" } } },
  });
  return NextResponse.json({ laporan });
}

interface SaveBody {
  judul: string;
  bulan: number;
  tahun: number;
  namaFile: string;
  catatan?: string;
  rows: ParsedRow[];
  replace?: boolean;
}

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Hanya admin yang dapat menyimpan laporan." }, { status: 401 });
  }

  let body: SaveBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const { judul, bulan, tahun, namaFile, catatan, rows, replace } = body;
  const bulanInt = Math.round(Number(bulan));
  const tahunInt = Math.round(Number(tahun));

  if (!judul?.trim() || isNaN(bulanInt) || isNaN(tahunInt) || bulanInt < 1 || bulanInt > 12) {
    return NextResponse.json({ error: "Judul, bulan, dan tahun wajib diisi dengan benar." }, { status: 400 });
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json({ error: "Tidak ada baris data untuk disimpan." }, { status: 400 });
  }

  const existing = await db.laporan.findFirst({ where: { bulan: bulanInt, tahun: tahunInt } });
  if (existing && !replace) {
    return NextResponse.json(
      { error: `Laporan periode tersebut sudah ada (diupload ${existing.uploadedAt.toLocaleDateString("id-ID")}). Centang "Ganti data lama" untuk menimpanya.`, code: "EXISTS" },
      { status: 409 }
    );
  }

  const saved = await db.$transaction(async (tx) => {
    if (existing) {
      await tx.laporanBaris.deleteMany({ where: { laporanId: existing.id } });
      await tx.laporan.delete({ where: { id: existing.id } });
    }
    return tx.laporan.create({
      data: {
        judul: judul.trim(),
        bulan: bulanInt,
        tahun: tahunInt,
        namaFile: namaFile || "upload.xlsx",
        catatan: catatan?.trim() || null,
        baris: {
          create: rows.map((r, i) => ({
            golongan: String(r.golongan || `Baris ${i + 1}`),
            jumlahPelanggan: r.jumlahPelanggan ?? null,
            lembarRekening: r.lembarRekening ?? null,
            nilaiRekening: Number(r.nilaiRekening) || 0,
            uangSusulan: r.uangSusulan ?? null,
            urutan: i,
            keterangan: r.keterangan ?? null,
          })),
        },
      },
      include: { baris: true },
    });
  });

  return NextResponse.json({ ok: true, id: saved.id });
}
