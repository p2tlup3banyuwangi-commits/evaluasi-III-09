// Modul evaluasi: validasi konsistensi TOTAL = LPB + PASCA + sorotan otomatis
import { BagianAp2t, BarisAp2t, HasilValidasi, LaporanDetail } from "./types";

export const KATEGORI_NAMA: Record<string, string> = {
  S: "Sosial", R: "Rumah Tangga", B: "Bisnis", I: "Industri",
  P: "Pemerintah", T: "Tegangan Menengah", C: "Cinde", L: "Layanan Khusus",
};

export const KATEGORI_WARNA: Record<string, string> = {
  R: "#2563eb", B: "#f59e0b", I: "#10b981", S: "#8b5cf6",
  P: "#ec4899", L: "#64748b", C: "#f97316", T: "#14b8a6",
};

export const WARNA_JENIS: Record<string, string> = {
  LPB: "#f59e0b",
  PASCA: "#2563eb",
  TOTAL: "#0f172a",
};

export function grandBaris(bagian?: BagianAp2t): BarisAp2t | undefined {
  return bagian?.baris.find((b) => b.jenisBaris === "total");
}

function banding(field: string, label: string, total: number, gab: number, tolAbs = 2): {
  field: string; label: string; total: number; lpbPlusPasca: number; selisih: number; ok: boolean;
} {
  const selisih = total - gab;
  const ok = Math.abs(selisih) <= Math.max(tolAbs, Math.abs(gab) * 1e-6);
  return { field, label, total, lpbPlusPasca: gab, selisih, ok };
}

/** Validasi TOTAL (hasil upload) vs LPB + PASCA — di Laporan 1 */
export function hitungValidasi(bagian: BagianAp2t[]): HasilValidasi {
  const lap1 = bagian.filter((b) => b.tipe === "LAP1");
  const tot = lap1.find((b) => b.jenis === "TOTAL");
  const lpb = lap1.find((b) => b.jenis === "LPB");
  const pasca = lap1.find((b) => b.jenis === "PASCA");
  const adaTotalUpload = tot?.sumber === "upload";
  if (!tot || !lpb || !pasca) {
    return { adaTotalUpload, ok: true, utama: [], kategori: [] };
  }
  const gT = grandBaris(tot);
  const gL = grandBaris(lpb);
  const gP = grandBaris(pasca);
  const utama: HasilValidasi["utama"] = [];
  if (gT && gL && gP) {
    const pasangan: [string, string, number][] = [
      ["pelanggan", "Pelanggan", 0],
      ["daya", "Daya (VA)", 2],
      ["kwh", "Pemakaian kWh", 0.01],
      ["biayaBeban", "Biaya Beban (Rp)", 2],
      ["biayaKwh", "Biaya kWh (Rp)", 2],
      ["biayaKvarh", "Biaya kVarh (Rp)", 2],
      ["jumlah", "Jumlah (Rp)", 2],
    ];
    for (const [f, label, tol] of pasangan) {
      utama.push(banding(
        f, label,
        (gT[f as keyof BarisAp2t] as number) ?? 0,
        ((gL[f as keyof BarisAp2t] as number) ?? 0) + ((gP[f as keyof BarisAp2t] as number) ?? 0),
        tol,
      ));
    }
  }
  const kategori: HasilValidasi["kategori"] = [];
  const subTot = new Map(tot.baris.filter((b) => b.jenisBaris === "subtotal").map((b) => [b.kategori!, b]));
  const subL = new Map(lpb.baris.filter((b) => b.jenisBaris === "subtotal").map((b) => [b.kategori!, b]));
  const subP = new Map(pasca.baris.filter((b) => b.jenisBaris === "subtotal").map((b) => [b.kategori!, b]));
  for (const k of Object.keys(KATEGORI_NAMA)) {
    const t = subTot.get(k);
    if (!t) continue;
    const gab = (subL.get(k)?.jumlah ?? 0) + (subP.get(k)?.jumlah ?? 0);
    const r = banding(k, KATEGORI_NAMA[k], t.jumlah ?? 0, gab, 2);
    kategori.push({ kategori: k, nama: r.label, total: r.total, lpbPlusPasca: r.lpbPlusPasca, selisih: r.selisih, ok: r.ok });
  }
  const ok = utama.every((x) => x.ok) && kategori.every((x) => x.ok);
  return { adaTotalUpload, ok, utama, kategori };
}

/** Sorotan otomatis untuk panel evaluasi */
export function buatSorotan(detail: LaporanDetail): { ikon: "zap" | "users" | "trend" | "check" | "alert" | "wallet"; teks: string }[] {
  const hasil: { ikon: "zap" | "users" | "trend" | "check" | "alert" | "wallet"; teks: string }[] = [];
  const totalLap1 = detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL");
  const g = grandBaris(totalLap1);
  if (!g) return hasil;
  const jumlah = g.jumlah ?? 0;
  const kwh = g.kwh ?? 0;
  const plg = g.pelanggan ?? 0;

  // Kontribusi kategori terbesar
  const subs = totalLap1?.baris.filter((b) => b.jenisBaris === "subtotal" && (b.jumlah ?? 0) > 0) ?? [];
  if (subs.length > 0 && jumlah > 0) {
    const urut = [...subs].sort((a, b) => (b.jumlah ?? 0) - (a.jumlah ?? 0));
    const top = urut[0];
    const dua = urut.slice(0, 3).map((s) => `${KATEGORI_NAMA[s.kategori!]} ${(100 * (s.jumlah ?? 0) / jumlah).toFixed(1)}%`).join(", ");
    hasil.push({
      ikon: "zap",
      teks: `Kontributor pendapatan terbesar: ${dua}. Golongan ${KATEGORI_NAMA[top.kategori!]} menyumbang ${(100 * (top.jumlah ?? 0) / jumlah).toFixed(1)}% (Rp ${(top.jumlah ?? 0).toLocaleString("id-ID")}).`,
    });
  }
  // LPB vs PASCA
  const lpbG = grandBaris(detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "LPB"));
  const pasG = grandBaris(detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "PASCA"));
  if (lpbG && pasG && jumlah > 0) {
    const l = lpbG.jumlah ?? 0;
    const p = pasG.jumlah ?? 0;
    hasil.push({
      ikon: "wallet",
      teks: `Prabayar (LPB) Rp ${(l).toLocaleString("id-ID")} (${(100 * l / jumlah).toFixed(1)}%) vs Pascabayar Rp ${(p).toLocaleString("id-ID")} (${(100 * p / jumlah).toFixed(1)}%) dari total penjualan.`,
    });
  }
  // Intensitas
  if (kwh > 0 && plg > 0) {
    hasil.push({
      ikon: "users",
      teks: `Rata-rata pemakaian ${(kwh / plg).toFixed(1)} kWh/pelanggan dan tarif efektif Rp ${(jumlah / kwh).toLocaleString("id-ID", { maximumFractionDigits: 0 })}/kWh untuk ${plg.toLocaleString("id-ID")} pelanggan.`,
    });
  }
  // YTD dari EIS
  const eis = detail.eis;
  if (eis?.ytdIniTot && eis?.ytdLaluTot) {
    const delta = eis.ytdIniTot - eis.ytdLaluTot;
    const tumbuh = eis.ytdLaluTot > 0 ? (100 * delta / eis.ytdLaluTot) : 0;
    const tanda = delta >= 0 ? "bertambah" : "berkurang";
    const tandaPct = tumbuh >= 0 ? "+" : "";
    hasil.push({
      ikon: "trend",
      teks: `Kumulatif s/d bulan ini Rp ${(eis.ytdIniTot / 1e12).toLocaleString("id-ID", { maximumFractionDigits: 2 })} T, ${tanda} Rp ${(Math.abs(delta) / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M (${tandaPct}${tumbuh.toFixed(1)}%) dari kumulatif bulan lalu.`,
    });
  }
  // Rekonsiliasi EIS
  if (eis?.iii09Hal1Tot !== undefined) {
    const selisih = (eis.selisihTot ?? 0);
    if (Math.abs(selisih) <= 2 && Math.abs((eis.iii09Hal1Tot ?? 0) - jumlah) <= 2) {
      hasil.push({ ikon: "check", teks: "Rekonsiliasi EIS ↔ TUL III-09 sempurna: penetapan - pembatalan = laporan III-09 (selisih Rp 0)." });
    } else {
      hasil.push({ ikon: "alert", teks: `Rekonsiliasi EIS ↔ TUL III-09 menemukan selisih Rp ${Math.abs(selisih).toLocaleString("id-ID")} — perlu ditelusuri.` });
    }
  }
  // Validasi internal
  // "Lulus" hanya boleh dinyatakan bila LPB & PASCA ada dan benar-benar dibandingkan
  // (hitungValidasi mengembalikan ok=true bila salah satunya tidak ada).
  if (detail.validasi.adaTotalUpload && !lpbG) {
    hasil.push({ ikon: "alert", teks: "Validasi TOTAL tidak dapat dilakukan: bagian LPB belum tersedia di laporan ini." });
  } else if (detail.validasi.adaTotalUpload && !pasG) {
    hasil.push({ ikon: "alert", teks: "Validasi TOTAL tidak dapat dilakukan: bagian Pascabayar belum tersedia di laporan ini." });
  } else if (detail.validasi.adaTotalUpload && detail.validasi.ok) {
    hasil.push({ ikon: "check", teks: "Validasi internal lulus: file TOTAL benar-benar sama dengan LPB + PASCA di semua golongan." });
  } else if (detail.validasi.adaTotalUpload) {
    const beda = detail.validasi.utama.filter((x) => !x.ok).length + detail.validasi.kategori.filter((x) => !x.ok).length;
    hasil.push({ ikon: "alert", teks: `Validasi internal menemukan ${beda} ketidaksesuaian antara file TOTAL dan LPB+PASCA.` });
  }
  // Catatan LPB
  if (eis?.penerimaanRealTot && eis?.lpbSkdirTot) {
    hasil.push({
      ikon: "wallet",
      teks: `Penerimaan real token Rp ${(eis.penerimaanRealTot / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M (kumulatif Jan-Okt) terhadap penjualan LPB III-09 Rp ${(eis.lpbSkdirTot / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M; saldo penerimaan di muka Rp ${((eis.saldoDiMukaTot ?? 0) / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M.`,
    });
  }
  return hasil;
}

/** Delta antar dua nilai untuk KPI */
export function deltaPct(kini: number | null, lalu: number | null): number | null {
  if (kini === null || lalu === null || lalu === 0) return null;
  return 100 * (kini - lalu) / Math.abs(lalu);
}
