// Logika modul Kinerja KPI (Kontrak Manajemen): seed awal, rumus capaian, agregasi NKO.
// Rumus capaian mengikuti file "REALISASI KINERJA 2026_UP3BWG":
//   polaritas naik  : capaian = real / target x 100
//   polaritas turun : capaian = (2 - real / target) x 100 (dibatasi min. 0)
//   capaian maks    : dibatasi 110 (atau 100 untuk KPI ber-target 100% / placeholder)
import { db } from "@/lib/db";
import { DATA_KINERJA } from "@/lib/data-kinerja";

export interface KpiHasil {
  id: string;
  no: string | null;
  nama: string;
  pol: string | null;
  satuan: string | null;
  bobot: number | null;
  targetTahun: number | null;
  target: number | null; // target kumulatif s.d. bulan terpilih
  real: number | null;
  cap: number | null;
  capMax: number | null;
  nilai: number | null;
}

export interface UnitHasil {
  id: string;
  kode: string;
  nama: string;
  tipe: string;
  nko: number | null;
  kpis: KpiHasil[];
}

/** Rumus capaian (%) — null bila target/realisasi bukan angka */
export function hitungCapaian(
  pol: string | null | undefined,
  target: number | null,
  real: number | null
): number | null {
  if (target === null || target === undefined || real === null || real === undefined) return null;
  if (!isFinite(target) || !isFinite(real) || target === 0) return null;
  const rasio = real / target;
  if (pol === "turun") return Math.max(0, 2 - rasio) * 100;
  return rasio * 100;
}

/** Batas capaian maksimum per KPI (konvensi file sumber) */
export function batasCapaian(
  pol: string | null | undefined,
  satuan: string | null | undefined,
  targetTahun: number | null
): number {
  if (pol === "turun") return Infinity; // capaian turun tidak dibatasi atas (bisa >100)
  if (satuan === "%" && targetTahun === 100) return 100;
  if (targetTahun !== null && targetTahun < 1) return 100; // baris placeholder 0.0005
  return 110;
}

/** Hitung capaian, capaian maks & nilai bobot untuk satu KPI */
export function evaluasiKpi(
  kpi: {
    id: string;
    no: string | null;
    nama: string;
    polaritas: string | null;
    satuan: string | null;
    bobot: number | null;
    targetTahun: number | null;
    targetBulan: unknown;
  },
  bulan: number,
  realMap: Map<number, number>
): KpiHasil {
  let target: number | null = null;
  if (Array.isArray(kpi.targetBulan)) {
    const v = (kpi.targetBulan as (number | null)[])[bulan - 1];
    if (typeof v === "number" && isFinite(v)) target = v;
  }
  const real = realMap.get(bulan) ?? null;
  const cap = hitungCapaian(kpi.polaritas, target, real);
  const batas = batasCapaian(kpi.polaritas, kpi.satuan, kpi.targetTahun);
  const capMax = cap === null ? null : Math.min(batas, cap);
  const nilai =
    capMax !== null && kpi.bobot !== null && kpi.bobot !== undefined
      ? (kpi.bobot * capMax) / 100
      : null;
  return {
    id: kpi.id,
    no: kpi.no,
    nama: kpi.nama,
    pol: kpi.polaritas,
    satuan: kpi.satuan,
    bobot: kpi.bobot,
    targetTahun: kpi.targetTahun,
    target,
    real,
    cap: cap === null ? null : Math.round(cap * 100) / 100,
    capMax: capMax === null ? null : Math.round(capMax * 100) / 100,
    nilai: nilai === null ? null : Math.round(nilai * 100) / 100,
  };
}

/** Seed idempoten: isi unit + KPI + target + realisasi awal (s.d. OKT) bila database kosong */
export async function pastikanSeedKinerja(oleh?: string): Promise<void> {
  const jumlah = await db.kinerjaUnit.count();
  if (jumlah > 0) return;
  for (const unit of DATA_KINERJA) {
    const u = await db.kinerjaUnit.create({
      data: { kode: unit.kode, nama: unit.nama, tipe: unit.tipe },
    });
    let urutan = 0;
    for (const k of unit.kpis) {
      urutan += 1;
      const kpi = await db.kinerjaKpi.create({
        data: {
          unitId: u.id,
          urutan,
          no: k.no || null,
          nama: k.nama,
          polaritas: k.pol === "naik" || k.pol === "turun" ? k.pol : k.pol === "↑" ? "naik" : k.pol === "↓" ? "turun" : null,
          satuan: k.satuan || null,
          bobot: k.bobot,
          targetTahun: k.targetTahun,
          targetBulan: k.targetBulan,
        },
      });
      if (k.realSdOkt !== null && k.realSdOkt !== undefined) {
        await db.kinerjaRealisasi.create({
          data: { kpiId: kpi.id, bulan: 10, nilai: k.realSdOkt, oleh: oleh ?? "impor awal" },
        });
      }
    }
  }
}

/** Ambil seluruh unit beserta evaluasi per bulan */
export async function ambilKinerja(bulan: number): Promise<UnitHasil[]> {
  const units = await db.kinerjaUnit.findMany({
    orderBy: { kode: "asc" },
    include: {
      kpi: {
        orderBy: { urutan: "asc" },
        include: { realisasi: { orderBy: { bulan: "asc" } } },
      },
    },
  });
  return units.map((u) => {
    const kpis = u.kpi.map((k) =>
      evaluasiKpi(
        k,
        bulan,
        new Map(k.realisasi.map((r) => [r.bulan, r.nilai] as [number, number]))
      )
    );
    const totalBobot = kpis.reduce((a, k) => a + (k.nilai ?? 0), 0);
    const adaNilai = kpis.some((k) => k.nilai !== null);
    return {
      id: u.id,
      kode: u.kode,
      nama: u.nama,
      tipe: u.tipe,
      nko: adaNilai ? Math.round(totalBobot * 10000) / 10000 : null,
      kpis,
    };
  });
}

/** Cek apakah sesi boleh mengubah data unit tertentu (UP3 = bypass semua unit) */
export function bolehUbahUnit(
  role: "ADMIN" | "UP3" | "ULP",
  ulpUser: string | null | undefined,
  namaUnit: string
): boolean {
  if (role === "ADMIN" || role === "UP3") return true;
  return !!ulpUser && ulpUser.trim().toUpperCase() === namaUnit.trim().toUpperCase();
}

