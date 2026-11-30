import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";
import { pastikanSeedKinerja } from "@/lib/kinerja";

const PETA_BULAN: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MEI: 5, JUN: 6,
  JUL: 7, AGS: 8, AGUSTUS: 8, SEP: 9, OKT: 10, NOV: 11, DES: 12,
};

function angka(v: unknown): number | null {
  return typeof v === "number" && isFinite(v) ? v : null;
}

function teks(v: unknown): string {
  return String(v ?? "").replace(/\s+/g, " ").trim();
}

function normNama(v: unknown): string {
  return teks(v).toLowerCase();
}

function polaritas(v: unknown): string | null {
  const t = teks(v);
  if (t === "↑" || t.toLowerCase() === "naik") return "naik";
  if (t === "↓" || t.toLowerCase() === "turun") return "turun";
  return null;
}

interface BarisKpi {
  no: string;
  nama: string;
  pol: string | null;
  satuan: string;
  bobot: number | null;
  t1: number | null;
  tsd: number | null;
  real: number | null;
}

/** Baca satu sheet "Realisasi 5167x" menjadi daftar baris KPI + bulan laporan */
function bacaSheet(ws: XLSX.WorkSheet): { bulan: number; baris: BarisKpi[] } | null {
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null });
  if (grid.length < 15) return null;

  // Bulan laporan: cari sel bertuliskan "S.D. XXX" di 12 baris pertama
  let bulan = 0;
  cari: for (let r = 0; r < Math.min(12, grid.length); r++) {
    for (const sel of grid[r] ?? []) {
      const m = teks(sel).toUpperCase().match(/S\.?\s?D\.?\s+([A-Z]+)/);
      if (m && PETA_BULAN[m[1]]) { bulan = PETA_BULAN[m[1]]; break cari; }
    }
  }
  if (!bulan) return null;

  // Posisi kolom dideteksi dari baris header yang memuat "NO" dan "KPI"
  let kpiCol = -1, satuanCol = -1, bobotCol = -1;
  for (let r = 0; r < Math.min(15, grid.length); r++) {
    const row = grid[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const t = teks(row[c]).toUpperCase();
      if (t === "KPI") kpiCol = c;
      else if (t === "SATUAN") satuanCol = c;
      else if (t === "BOBOT") bobotCol = c;
    }
    if (kpiCol >= 0 && satuanCol >= 0 && bobotCol >= 0) break;
  }
  if (kpiCol < 0) return null;
  const polCol = kpiCol + 1;
  if (satuanCol < 0) satuanCol = kpiCol + 2;
  if (bobotCol < 0) bobotCol = satuanCol + 1;
  const t1Col = bobotCol + 1, tsdCol = bobotCol + 2, realCol = bobotCol + 3;

  const baris: BarisKpi[] = [];
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r] ?? [];
    const nama = teks(row[kpiCol]);
    if (!nama) continue;
    const upper = nama.toUpperCase();
    if (upper.includes("KEY PERFORMANCE")) continue;
    if (upper.startsWith("TOTAL")) continue;
    if (/^[\d.\s]+$/.test(nama)) continue; // baris penomoran 1.0 2.0 3.0
    if (nama.length <= 3) continue; // sisa sel panah/gabungan yang bergeser
    const satuan = teks(row[satuanCol]);
    const t1 = angka(row[t1Col]);
    const tsd = angka(row[tsdCol]);
    const real = angka(row[realCol]);
    if (!satuan && t1 === null && tsd === null && real === null) continue; // judul seksi
    baris.push({
      no: teks(row[kpiCol - 1]),
      nama,
      pol: polaritas(row[polCol]),
      satuan,
      bobot: angka(row[bobotCol]),
      t1, tsd, real,
    });
  }
  return baris.length ? { bulan, baris } : null;
}

/** POST impor file Excel REALISASI KINERJA (ADMIN/UP3) — memperbarui target & realisasi portal */
export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi || sesi.role === "ULP") {
    return NextResponse.json(
      { error: "Impor Excel hanya untuk ADMIN/UP3." },
      { status: 401 }
    );
  }
  const user = await db.user.findUnique({ where: { id: sesi.userId } });
  if (!user || !user.aktif) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  let file: File;
  try {
    const form = await request.formData();
    const f = form.get("file");
    if (!f || typeof f === "string") throw new Error("kosong");
    file = f as File;
  } catch {
    return NextResponse.json({ error: "File Excel tidak terkirim." }, { status: 400 });
  }

  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer" });
  } catch {
    return NextResponse.json({ error: "File tidak bisa dibaca sebagai Excel (.xls/.xlsx)." }, { status: 400 });
  }

  try {
    await pastikanSeedKinerja(user.nama);
  } catch {
    return NextResponse.json(
      { error: "Database belum siap. Jalankan prisma db push terlebih dahulu." },
      { status: 503 }
    );
  }

  const hasil: { unit: string; bulan: number; kpi: number; realisasi: number; baru: number }[] = [];

  for (const namaSheet of wb.SheetNames) {
    if (!namaSheet.toLowerCase().includes("realisasi") || !/5167/.test(namaSheet)) continue;
    const parsed = bacaSheet(wb.Sheets[namaSheet]);
    if (!parsed) continue;

    // Kode unit dari nama sheet: "Realisasi 5167 ..." / "Realisasi 51670 ..."
    const m = namaSheet.match(/5167\d?/);
    if (!m) continue;
    const unit = await db.kinerjaUnit.findUnique({ where: { kode: m[0] } });
    if (!unit) continue;

    // Peta KPI lama berdasar nama
    const kpiLama = await db.kinerjaKpi.findMany({ where: { unitId: unit.id } });
    const peta = new Map(kpiLama.map((k) => [normNama(k.nama), k]));
    let urutan = kpiLama.reduce((a, k) => Math.max(a, k.urutan), 0);

    let diisi = 0, realisasiBaru = 0, kpiBaru = 0;
    for (const b of parsed.baris) {
      let kpi = peta.get(normNama(b.nama));
      if (!kpi) {
        urutan += 1;
        kpi = await db.kinerjaKpi.create({
          data: {
            unitId: unit.id, urutan, no: b.no || null, nama: b.nama,
            polaritas: b.pol, satuan: b.satuan || null, bobot: b.bobot,
            targetTahun: b.t1, targetBulan: new Array(12).fill(null),
          },
        });
        peta.set(normNama(b.nama), kpi);
        kpiBaru += 1;
      }

      const data: Record<string, unknown> = {};
      if (b.pol) data.polaritas = b.pol;
      if (b.satuan) data.satuan = b.satuan;
      if (b.bobot !== null) data.bobot = b.bobot;
      if (b.t1 !== null) data.targetTahun = b.t1;
      if (b.tsd !== null) {
        const arr = Array.isArray(kpi.targetBulan) ? [...(kpi.targetBulan as (number | null)[])] : new Array(12).fill(null);
        while (arr.length < 12) arr.push(null);
        arr[parsed.bulan - 1] = b.tsd;
        data.targetBulan = arr;
      }
      if (Object.keys(data).length) {
        await db.kinerjaKpi.update({ where: { id: kpi.id }, data });
      }

      if (b.real !== null) {
        await db.kinerjaRealisasi.upsert({
          where: { kpiId_bulan: { kpiId: kpi.id, bulan: parsed.bulan } },
          update: { nilai: b.real, oleh: user.nama, updatedAt: new Date() },
          create: { kpiId: kpi.id, bulan: parsed.bulan, nilai: b.real, oleh: user.nama },
        });
        realisasiBaru += 1;
      }
      diisi += 1;
    }
    hasil.push({ unit: unit.nama, bulan: parsed.bulan, kpi: diisi, realisasi: realisasiBaru, baru: kpiBaru });
  }

  if (!hasil.length) {
    return NextResponse.json(
      { error: "Tidak ada sheet 'Realisasi 5167/51670/...' yang dikenali dalam file itu." },
      { status: 422 }
    );
  }
  return NextResponse.json({ ok: true, hasil });
}
