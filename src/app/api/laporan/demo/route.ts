import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";

/** Data demo 6 bulan terakhir untuk menguji dashboard (ditandai DEMO). */
const DEMO_BASE = [
  { golongan: "R.1 /TR 450 VA", pelanggan: 12450, nilaiPerPlg: 68000 },
  { golongan: "R.1 /TR 900 VA", pelanggan: 9820, nilaiPerPlg: 142000 },
  { golongan: "R.1M /TR 1300 VA", pelanggan: 5410, nilaiPerPlg: 265000 },
  { golongan: "R.1M /TR 2200 VA", pelanggan: 1180, nilaiPerPlg: 520000 },
  { golongan: "B.1 /TR 1300 VA", pelanggan: 640, nilaiPerPlg: 740000 },
  { golongan: "B.2 /TR 1300-5800 VA", pelanggan: 210, nilaiPerPlg: 1950000 },
  { golongan: "P.1 /TR 6600 VA", pelanggan: 85, nilaiPerPlg: 8600000 },
  { golongan: "L /TR PJU", pelanggan: 1, nilaiPerPlg: 78000000 },
];

function kategoriGolongan(label: string): string {
  return label.trim().charAt(0).toUpperCase();
}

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

    // Jangan menambahkan data demo bila periode tersebut sudah berisi laporan.
    const existing = await db.laporan.findFirst({ where: { bulan, tahun } });
    if (existing) continue;

    const factor = 0.96 + Math.random() * 0.09;
    const barisData = DEMO_BASE.map((g, i) => {
      const pelanggan = Math.round(g.pelanggan * factor);
      return {
        label: g.golongan,
        kategori: kategoriGolongan(g.golongan),
        jenisBaris: "detail" as const,
        urutan: i,
        pelanggan,
        jumlah: Math.round(pelanggan * g.nilaiPerPlg * factor * (1 + Math.random() * 0.04)),
      };
    });
    const totalRealisasi = barisData.reduce((a, b) => a + b.jumlah, 0);
    const totalPelanggan = barisData.reduce((a, b) => a + b.pelanggan, 0);

    await db.laporan.create({
      data: {
        bulan,
        tahun,
        unit: "UP3 DEMO",
        uid: "UID DEMO",
        status: "DEMO",
        catatan: "Data contoh untuk pengujian dashboard. Hapus setelah data asli diunggah.",
        oleh: "Administrator",
        bagian: {
          create: {
            jenis: "TOTAL",
            tipe: "LAP1",
            sumber: "hitung",
            baris: {
              create: [
                ...barisData,
                {
                  label: "JUMLAH",
                  kategori: null,
                  jenisBaris: "total",
                  urutan: barisData.length,
                  pelanggan: totalPelanggan,
                  jumlah: totalRealisasi,
                },
              ],
            },
          },
        },
      },
    });

    // Target demo: sekitar 92-108% dari realisasi agar evaluasi bervariasi.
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
