"use client";

/** Menu Perbandingan MoM (Month over Month): membandingkan periode terpilih
 *  dengan bulan sebelumnya dari dua sumber data:
 *   1. Laporan AP2T (pendapatan, kWh, pelanggan, daya, tarif efektif)
 *   2. SIMPEL-S (susut %, salur, jual per ULP & UP3)
 *  Periode diikuti dari PeriodeBar global — bulan & tahun terpisah. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowDownRight, ArrowUpRight, GitCompareArrows, Loader2, Minus } from "lucide-react";
import { NAMA_BULAN, formatRupiah, formatRupiahRingkas } from "@/lib/format";
import { deltaPct } from "@/lib/evaluasi";
import { LaporanDetail, LaporanRingkas } from "@/lib/types";

interface BarisSimpel {
  wilayah: string;
  salur: number | null;
  jual: number | null;
  persen: number | null;
}

interface DataSimpelRingkas {
  bulan: number;
  tahun: number;
  namaBulan: string;
  rekap: BarisSimpel[];
}

interface BarisBanding {
  label: string;
  kini: number | null;
  lalu: number | null;
  satuan?: string;
  /** true = kenaikan justru buruk (mis. susut %) */
  terbalik?: boolean;
  /** tipe format */
  tipe?: "angka" | "rupiah" | "desimal";
}

function periodeLalu(bulan: number, tahun: number) {
  return bulan === 1 ? { bulan: 12, tahun: tahun - 1 } : { bulan: bulan - 1, tahun };
}

function fmtNilai(n: number | null, tipe: BarisBanding["tipe"]): string {
  if (n === null || n === undefined || !isFinite(n)) return "-";
  if (tipe === "rupiah") return formatRupiahRingkas(n);
  if (tipe === "desimal")
    return n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  return Math.round(n).toLocaleString("id-ID");
}

function fmtSelisih(sel: number | null): string {
  if (sel === null || !isFinite(sel)) return "-";
  const tanda = sel > 0 ? "+" : sel < 0 ? "-" : "±";
  return tanda + Math.abs(sel).toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

/** Panah & warna perubahan. terbalik: naik = buruk */
function Delta({ sel, pct, terbalik }: { sel: number | null; pct: number | null; terbalik?: boolean }) {
  if (sel === null || pct === null || (Math.abs(sel) < 1e-9 && Math.abs(pct) < 0.05)) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
        <Minus className="h-3 w-3" /> 0
      </span>
    );
  }
  const naik = sel > 0;
  const baik = terbalik ? !naik : naik;
  const Icon = naik ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
        baik ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
      }`}
    >
      <Icon className="h-3 w-3" />
      {fmtSelisih(sel)}
      {pct !== null && isFinite(pct) ? ` (${pct.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)` : ""}
    </span>
  );
}

export function PerbandinganPanel({
  open,
  onOpenChange,
  laporanList,
  bulan,
  tahun,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  laporanList: LaporanRingkas[];
  bulan: number;
  tahun: number;
}) {
  const [detailKini, setDetailKini] = useState<LaporanDetail | null>(null);
  const [detailLalu, setDetailLalu] = useState<LaporanDetail | null>(null);
  const [simpelKini, setSimpelKini] = useState<DataSimpelRingkas | null>(null);
  const [simpelLalu, setSimpelLalu] = useState<DataSimpelRingkas | null>(null);
  const [memuat, setMemuat] = useState(false);

  const lalu = periodeLalu(bulan, tahun);
  const laporanKini = useMemo(
    () => laporanList.find((l) => l.bulan === bulan && l.tahun === tahun) ?? null,
    [laporanList, bulan, tahun]
  );
  const laporanLalu = useMemo(
    () => laporanList.find((l) => l.bulan === lalu.bulan && l.tahun === lalu.tahun) ?? null,
    [laporanList, lalu]
  );

  const muatSemua = useCallback(async () => {
    setMemuat(true);
    const ambilDetail = async (id: string): Promise<LaporanDetail | null> => {
      try {
        const res = await fetch(`/api/laporan/${id}`);
        const d = await res.json();
        return res.ok && d.laporan ? (d.laporan as LaporanDetail) : null;
      } catch {
        return null;
      }
    };
    const ambilSimpel = async (b: number, t: number): Promise<DataSimpelRingkas | null> => {
      try {
        const res = await fetch(`/api/simpel/baca?bulan=${b}&tahun=${t}`);
        const d = await res.json();
        return res.ok ? (d as DataSimpelRingkas) : null;
      } catch {
        return null;
      }
    };
    const [dk, dl, sk, sl] = await Promise.all([
      laporanKini ? ambilDetail(laporanKini.id) : Promise.resolve(null),
      laporanLalu ? ambilDetail(laporanLalu.id) : Promise.resolve(null),
      ambilSimpel(bulan, tahun),
      ambilSimpel(lalu.bulan, lalu.tahun),
    ]);
    setDetailKini(dk);
    setDetailLalu(dl);
    setSimpelKini(sk);
    setSimpelLalu(sl);
    setMemuat(false);
  }, [laporanKini, laporanLalu, bulan, tahun, lalu]);

  useEffect(() => {
    if (!open) return;
    let batal = false;
    (async () => {
      // Microtask dulu supaya setState tidak sinkron di dalam efek
      await Promise.resolve();
      if (batal) return;
      await muatSemua();
    })();
    return () => {
      batal = true;
    };
  }, [open, muatSemua]);

  // ---- Baris perbandingan AP2T ----
  const barisAp2t = useMemo<BarisBanding[]>(() => {
    const g = (d: LaporanDetail | null) =>
      d?.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL")?.baris.find(
        (b) => b.jenisBaris === "total"
      ) ?? null;
    const gKini = g(detailKini);
    const gLalu = g(detailLalu);
    return [
      {
        label: "Pendapatan (Rp)",
        kini: gKini?.jumlah ?? null,
        lalu: gLalu?.jumlah ?? null,
        tipe: "rupiah",
      },
      {
        label: "Energi Terjual (kWh)",
        kini: gKini?.kwh ?? null,
        lalu: gLalu?.kwh ?? null,
        tipe: "angka",
      },
      {
        label: "Pelanggan Terlayani",
        kini: gKini?.pelanggan ?? null,
        lalu: gLalu?.pelanggan ?? null,
        tipe: "angka",
      },
      {
        label: "Daya Teraan (VA)",
        kini: gKini?.daya ?? null,
        lalu: gLalu?.daya ?? null,
        tipe: "angka",
      },
      {
        label: "Tarif Efektif (Rp/kWh)",
        kini: gKini?.jumlah && gKini?.kwh ? gKini.jumlah / gKini.kwh : null,
        lalu: gLalu?.jumlah && gLalu?.kwh ? gLalu.jumlah / gLalu.kwh : null,
        tipe: "desimal",
      },
    ];
  }, [detailKini, detailLalu]);

  // ---- Baris perbandingan SIMPEL-S (susut % per wilayah) ----
  const barisSimpel = useMemo<BarisBanding[]>(() => {
    if (!simpelKini || !simpelLalu) return [];
    const cari = (d: DataSimpelRingkas, wilayah: string) =>
      d.rekap.find((r) => r.wilayah.toUpperCase() === wilayah.toUpperCase()) ?? null;
    const hasil: BarisBanding[] = [];
    const up3Kini = cari(simpelKini, "BANYUWANGI");
    const up3Lalu = cari(simpelLalu, "BANYUWANGI");
    if (up3Kini || up3Lalu) {
      hasil.push({
        label: "Susut UP3 Banyuwangi (%)",
        kini: up3Kini?.persen ?? null,
        lalu: up3Lalu?.persen ?? null,
        terbalik: true,
        tipe: "desimal",
      });
      hasil.push({
        label: "Salur UP3 (kWh)",
        kini: up3Kini?.salur ?? null,
        lalu: up3Lalu?.salur ?? null,
        tipe: "angka",
      });
      hasil.push({
        label: "Jual UP3 (kWh)",
        kini: up3Kini?.jual ?? null,
        lalu: up3Lalu?.jual ?? null,
        tipe: "angka",
      });
    }
    for (const r of simpelKini.rekap) {
      if (r.wilayah.toUpperCase() === "BANYUWANGI") continue;
      const l = cari(simpelLalu, r.wilayah);
      hasil.push({
        label: `Susut ${r.wilayah} (%)`,
        kini: r.persen,
        lalu: l?.persen ?? null,
        terbalik: true,
        tipe: "desimal",
      });
    }
    return hasil;
  }, [simpelKini, simpelLalu]);

  // Ringkasan otomatis
  const insight = useMemo(() => {
    const potongan: string[] = [];
    const ap = barisAp2t[0];
    if (ap && ap.kini !== null && ap.lalu !== null && ap.lalu !== 0) {
      const d = deltaPct(ap.kini, ap.lalu);
      if (d !== null)
        potongan.push(
          `Pendapatan ${d >= 0 ? "naik" : "turun"} ${Math.abs(d).toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dibanding ${NAMA_BULAN[lalu.bulan - 1]} ${lalu.tahun}`
        );
    }
    const su = barisSimpel[0];
    if (su && su.kini !== null && su.lalu !== null) {
      const sel = su.kini - su.lalu;
      if (Math.abs(sel) >= 0.005)
        potongan.push(
          `Susut UP3 ${sel > 0 ? "memburuk" : "membaik"} ${Math.abs(sel).toLocaleString("id-ID", { maximumFractionDigits: 2 })} poin persen`
        );
    }
    if (laporanKini && !laporanLalu)
      potongan.push(
        `Laporan AP2T ${NAMA_BULAN[lalu.bulan - 1]} ${lalu.tahun} belum tersedia, perbandingan AP2T tidak bisa dihitung`
      );
    return potongan;
  }, [barisAp2t, barisSimpel, laporanKini, laporanLalu, lalu]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitCompareArrows className="h-5 w-5 text-amber-500" />
            Perbandingan dengan Bulan Sebelumnya
          </DialogTitle>
          <DialogDescription>
            {NAMA_BULAN[bulan - 1]} {tahun} vs {NAMA_BULAN[lalu.bulan - 1]} {lalu.tahun} — dari
            Laporan AP2T &amp; SIMPEL-S (periode mengikuti pilihan di Periode Data)
          </DialogDescription>
        </DialogHeader>

        {memuat ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
            Mengambil data kedua periode (AP2T &amp; SIMPEL-S)...
          </div>
        ) : (
          <div className="space-y-5">
            {insight.length > 0 && (
              <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <p className="mb-1 font-semibold">Ringkasan perubahan</p>
                <ul className="list-inside list-disc space-y-0.5">
                  {insight.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* AP2T */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Badge className="bg-[#0f172a] text-white">Laporan AP2T</Badge>
                {!laporanKini && (
                  <Badge variant="outline" className="text-xs text-amber-600">
                    laporan {NAMA_BULAN[bulan - 1]} belum ada
                  </Badge>
                )}
                {!laporanLalu && (
                  <Badge variant="outline" className="text-xs text-amber-600">
                    laporan {NAMA_BULAN[lalu.bulan - 1]} belum ada
                  </Badge>
                )}
              </div>
              {laporanKini && laporanLalu ? (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Metrik</th>
                        <th className="px-3 py-2 text-right font-medium">
                          {NAMA_BULAN[bulan - 1]}
                        </th>
                        <th className="px-3 py-2 text-right font-medium">
                          {NAMA_BULAN[lalu.bulan - 1]}
                        </th>
                        <th className="px-3 py-2 text-right font-medium">Perubahan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {barisAp2t.map((b) => {
                        const sel =
                          b.kini !== null && b.lalu !== null ? b.kini - b.lalu : null;
                        const pct =
                          b.kini !== null && b.lalu !== null ? deltaPct(b.kini, b.lalu) : null;
                        return (
                          <tr key={b.label} className="border-t">
                            <td className="px-3 py-2 font-medium text-slate-700">{b.label}</td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">
                              {fmtNilai(b.kini, b.tipe)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-500">
                              {fmtNilai(b.lalu, b.tipe)}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <Delta sel={sel} pct={pct} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                  Perbandingan AP2T butuh laporan dua bulan sekaligus. Unggah file laporan bulan
                  yang belum ada lewat tombol Unggah Excel.
                </p>
              )}
            </div>

            {/* SIMPEL-S */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Badge className="bg-sky-600 text-white">SIMPEL-S</Badge>
                {!simpelKini && (
                  <Badge variant="outline" className="text-xs text-amber-600">
                    data {NAMA_BULAN[bulan - 1]} {tahun} tidak terbaca
                  </Badge>
                )}
                {!simpelLalu && (
                  <Badge variant="outline" className="text-xs text-amber-600">
                    data {NAMA_BULAN[lalu.bulan - 1]} {lalu.tahun} tidak terbaca
                  </Badge>
                )}
              </div>
              {barisSimpel.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Metrik Susut</th>
                        <th className="px-3 py-2 text-right font-medium">
                          {NAMA_BULAN[bulan - 1]}
                        </th>
                        <th className="px-3 py-2 text-right font-medium">
                          {NAMA_BULAN[lalu.bulan - 1]}
                        </th>
                        <th className="px-3 py-2 text-right font-medium">Perubahan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {barisSimpel.map((b) => {
                        const sel =
                          b.kini !== null && b.lalu !== null ? b.kini - b.lalu : null;
                        const pct =
                          b.kini !== null &&
                          b.lalu !== null &&
                          b.lalu !== 0 &&
                          b.tipe !== "desimal"
                            ? deltaPct(b.kini, b.lalu)
                            : null;
                        return (
                          <tr key={b.label} className="border-t">
                            <td className="px-3 py-2 font-medium text-slate-700">{b.label}</td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">
                              {fmtNilai(b.kini, b.tipe)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-500">
                              {fmtNilai(b.lalu, b.tipe)}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <Delta sel={sel} pct={pct} terbalik={b.terbalik} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className="border-t bg-slate-50 px-3 py-1.5 text-[11px] text-muted-foreground">
                    Untuk susut % (poin persen): turun = membaik (hijau), naik = memburuk (merah).
                  </p>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                  Data SIMPEL-S salah satu periode tidak terbaca. Pastikan server SIMPEL-S dapat
                  dijangkau dan ada datanya untuk kedua bulan.
                </p>
              )}
            </div>

            <p className="text-[11px] text-muted-foreground">
              Nilai pendapatan ditampilkan ringkas (Rp … jt/M). Data SIMPEL-S dibaca real-time dari
              server monitoring susut; angka mengikuti periode yang dipilih di Periode Data.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
