import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";

/** Data demo 6 bulan terakhir untuk menguji dashboard (ditandai DEMO) */
const DEMO_BASE = [
  { golongan: "R1/TR 450 VA", pelanggan: 12450, nilaiPerPlg: 68000 },
  { golongan: "R1/TR 900 VA", pelanggan: 9820, nilaiPerPlg: 142000 },
  { golongan: "R1M 1300 VA", pelanggan: 5410, nilaiPerPlg: 265000 },
  { golongan: "R1M 2200 VA", pelanggan: 1180, nilaiPerPlg: 520000 },
  { golongan: "B1 1300 VA", pelanggan: 640, nilaiPerPlg: 740000 },
  { golongan: "B2 1300-5800 VA", pelanggan: 210, nilaiPerPlg: 1950000 },
  { golongan: "P1 6600 VA", pelanggan: 85, nilaiPerPlg: 8600000 },
  { golongan: "PJU", pelanggan: 1, nilaiPerPlg: 78000000 },
];

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Hanya admin yang dapat membuat data demo." }, { status: 401 });
  }

  const now = new Date();
  const created: string[] = [];

  for (let back = 5; back >= 0; back--) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const bulan = d.getMonth() + 1;
    const tahun = d.getFullYear();

    const existing = await db.laporan.findFirst({ where: { bulan, tahun } });
    if (existing) continue;

    const factor = 0.96 + Math.random() * 0.09; // variasi antar bulan
    const barisData = DEMO_BASE.map((g, i) => {
      const pelanggan = Math.round(g.pelanggan * factor);
      return {
        golongan: g.golongan,
        jumlahPelanggan: pelanggan,
        lembarRekening: pelanggan,
        nilaiRekening: Math.round(pelanggan * g.nilaiPerPlg * factor * (1 + Math.random() * 0.04)),
        uangSusulan: i === 2 ? Math.round(12000000 * factor) : 0,
        urutan: i,
      };
    });
    const totalRealisasi = barisData.reduce((a, b) => a + b.nilaiRekening, 0);

    await db.laporan.create({
      data: {
        judul: `Laporan TUL III-09 - ${["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][bulan]} ${tahun} (DEMO)`,
        bulan,
        tahun,
        namaFile: `demo-tul-iii-09-${tahun}-${String(bulan).padStart(2, "0")}.xlsx`,
        catatan: "Data contoh untuk pengujian dashboard. Hapus setelah data asli diupload.",
        baris: { create: barisData },
      },
    });

    // Target demo: sekitar 92-108% dari realisasi agar evaluasi bervariasi
    const nilaiTarget = Math.round(totalRealisasi * (0.92 + Math.random() * 0.16));
    await db.target.upsert({
      where: { bulan_tahun: { bulan, tahun } },
      update: { nilai: nilaiTarget },
      create: { bulan, tahun, nilai: nilaiTarget },
    });
    created.push(`${tahun}-${String(bulan).padStart(2, "0")}`);
  }

  return NextResponse.json({ ok: true, created });
}
