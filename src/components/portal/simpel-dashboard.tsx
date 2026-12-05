"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface BarisRekap {
  bulan: number;
  wilayah: string;
  salur: number | null;
  jual: number | null;
  susutKwh: number | null;
  persen: number | null;
  persenJtm: number | null;
  persenTrafo: number | null;
  persenJtr: number | null;
  persenSr: number | null;
  persenI2r: number | null;
}

interface DataSimpel {
  dibacaPada: string;
  server: string;
  unit: string | null;
  tahun: number;
  bulan: number;
  namaBulan: string;
  bulanTerakhir?: number | null;
  namaBulanTerakhir?: string | null;
  rekap: BarisRekap[];
  rekapTanpaEmin: BarisRekap[];
  neraca: {
    wilayah: string;
    beli: number | null;
    jualTm: number | null;
    jualTr: number | null;
    pemakaianSendiri: number | null;
    p2tl: number | null;
  }[];
  tren: {
    realisasi: (number | null)[];
    kumulatifRealisasi: (number | null)[];
    kumulatifTarget: (number | null)[];
  };
  susutPerUlp: { nama: string; realisasi: number | null; target: number | null }[];
}

const NAMA_BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const fmt = (n: number | null | undefined, desimal = 2) =>
  n === null || n === undefined || !isFinite(n)
    ? "-"
    : new Intl.NumberFormat("id-ID", { maximumFractionDigits: desimal }).format(n);

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Bagian dashboard: data real-time dari aplikasi SIMPEL-S (monitoring susut PLN).
 *  Mengikuti periode GLOBAL (bulan & tahun terpisah di PeriodeBar). */
export function SimpelDashboard({ bulan, tahun }: { bulan: number; tahun: number }) {
  const [data, setData] = useState<DataSimpel | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);
  const [membaca, setMembaca] = useState(true);

  const baca = useCallback(
    async (paksa = false) => {
      setMembaca(true);
      try {
        // paksa=1: server mengabaikan cache 5 menit dan menarik ulang SEMUA data
        // bulan terpilih langsung dari SIMPEL-S (login dulu, evaluasi mendetail).
        const res = await fetch(
          `/api/simpel/baca?bulan=${bulan}&tahun=${tahun}${paksa ? "&paksa=1" : ""}`
        );
        const json = await res.json();
        if (res.ok) {
          setData(json as DataSimpel);
          setGagal(null);
        } else {
          setGagal(json.error || "Gagal membaca data SIMPEL-S.");
        }
      } catch {
        setGagal("Gagal membaca data SIMPEL-S (jaringan).");
      } finally {
        setMembaca(false);
      }
    },
    [bulan, tahun]
  );

  useEffect(() => {
    baca();
  }, [baca]);

  const total = data?.rekap.find((b) => b.wilayah.toUpperCase() === "BANYUWANGI") ?? null;
  const totalTanpaEmin =
    data?.rekapTanpaEmin.find((b) => b.wilayah.toUpperCase() === "BANYUWANGI") ?? null;
  const barisUlp = data?.rekap.filter((b) => b.wilayah.toUpperCase() !== "BANYUWANGI") ?? [];
  const barisUlpTanpaEmin =
    data?.rekapTanpaEmin.filter((b) => b.wilayah.toUpperCase() !== "BANYUWANGI") ?? [];

  return (
    <section className="mb-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
          <Activity className="h-4 w-4 text-sky-600" />
          Data SIMPEL-S — Monitoring Susut UP3 Banyuwangi
          <Badge
            variant="outline"
            className="border-sky-300 bg-sky-50 text-[10px] font-medium text-sky-700"
          >
            REAL-TIME dari SIMPEL-S
          </Badge>
          <Badge
            variant="outline"
            className="border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-600"
          >
            Periode: {NAMA_BULAN_SINGKAT[bulan - 1]} {tahun}
          </Badge>
        </h2>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => baca(true)}
            disabled={membaca}
            title="Reload paksa: tarik ulang semua data bulan terpilih langsung dari SIMPEL-S (tanpa cache)"
          >
            {membaca ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            )}
            Perbarui
          </Button>
          <a
            href="https://194.233.74.59/auth/login"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Buka SIMPEL-S
            </Button>
          </a>
        </div>
      </div>

      {membaca && !data ? (
        <div className="flex items-center gap-2 rounded-2xl border bg-white p-5 text-sm text-muted-foreground shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Menghubungkan ke SIMPEL-S — login dulu,
          lalu membaca data periode terpilih...
        </div>
      ) : gagal && !data ? (
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{gagal}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Server portal selalu LOGIN dulu ke SIMPEL-S sebelum setiap singkron (login ulang
            otomatis bila sesi gugur) dan memilih periode sesuai pilihan evaluasi mendetail di
            situs SIMPEL-S. Pastikan server portal dapat menjangkau https://194.233.74.59 dan env
            SIMPEL_USER / SIMPEL_PASSWORD sudah benar.
          </p>
        </div>
      ) : data ? (
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium text-emerald-700">
            Dibaca langsung dari SIMPEL-S: {formatWaktu(data.dibacaPada)} · periode{" "}
            {data.namaBulan} {data.tahun}
            {data.unit ? ` · ${data.unit}` : ""}
          </p>

          {/* Rekap bulan terpilih masih kosong di SIMPEL-S (mis. N-1 sebelum
              input selesai): tampilkan info + SEMUA data lain yang tersedia. */}
          {barisUlp.length === 0 && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p className="font-semibold">
                Rekap detail {data.namaBulan} {data.tahun} belum tersedia di SIMPEL-S.
              </p>
              <p className="mt-1">
                Data rekap terakhir yang sudah masuk: {data.namaBulanTerakhir ?? "-"}{" "}
                {data.bulanTerakhir !== null && data.bulanTerakhir !== undefined
                  ? data.tahun
                  : ""}
                . Klik <span className="font-semibold">Perbarui</span> setelah data bulan ini
                diinput di SIMPEL-S — semua data bulan terpilih ditarik ulang langsung dari
                server (login dulu, tanpa cache).
              </p>
            </div>
          )}

          {/* Susut per ULP (map-susut) — tampil bila rekap bulan ini belum ada */}
          {barisUlp.length === 0 && data.susutPerUlp.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">ULP</th>
                    <th className="px-3 py-2 text-right font-medium">Susut Realisasi (%)</th>
                    <th className="px-3 py-2 text-right font-medium">Target (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.susutPerUlp.map((u) => (
                    <tr key={u.nama} className="border-t">
                      <td className="px-3 py-1.5 font-medium text-slate-700">{u.nama}</td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                        {fmt(u.realisasi)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-slate-500">
                        {fmt(u.target)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Ringkasan UP3 */}
          {total && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-sky-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-sky-600">
                  Susut UP3 ({data.namaBulan})
                </p>
                <p className="text-xl font-bold tabular-nums text-sky-900">{fmt(total.persen)}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Salur
                </p>
                <p className="text-xl font-bold tabular-nums text-slate-800">
                  {fmt(total.salur, 0)}
                </p>
                <p className="text-[10px] text-slate-400">kWh</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Jual
                </p>
                <p className="text-xl font-bold tabular-nums text-slate-800">
                  {fmt(total.jual, 0)}
                </p>
                <p className="text-[10px] text-slate-400">kWh</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-amber-600">
                  Kumulatif Realisasi
                </p>
                <p className="text-xl font-bold tabular-nums text-amber-900">
                  {fmt(
                    data.tren.kumulatifRealisasi[data.bulan - 1] ?? null
                  )}
                  %
                </p>
              </div>
            </div>
          )}

          {/* Tabel per ULP */}
          {barisUlp.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Wilayah</th>
                    <th className="px-3 py-2 text-right font-medium">Salur (kWh)</th>
                    <th className="px-3 py-2 text-right font-medium">Jual (kWh)</th>
                    <th className="px-3 py-2 text-right font-medium">Susut (kWh)</th>
                    <th className="px-3 py-2 text-right font-medium">Susut %</th>
                    <th className="px-3 py-2 text-right font-medium">I2R %</th>
                  </tr>
                </thead>
                <tbody>
                  {barisUlp.map((b) => (
                    <tr key={b.wilayah} className="border-t">
                      <td className="px-3 py-1.5 font-medium text-slate-700">{b.wilayah}</td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                        {fmt(b.salur)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                        {fmt(b.jual)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                        {fmt(b.susutKwh)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-3 py-1.5 text-right font-semibold tabular-nums ${
                          b.persen !== null && b.persen > 9 ? "text-red-600" : "text-slate-700"
                        }`}
                      >
                        {fmt(b.persen)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-slate-500">
                        {fmt(b.persenI2r)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Versi tanpa EMIN (disembunyikan di lipatan) */}
          {barisUlpTanpaEmin.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-[11px] font-medium text-slate-500">
                Rekap tanpa EMIN
                {totalTanpaEmin?.persen !== null && totalTanpaEmin?.persen !== undefined
                  ? ` — Susut UP3 ${fmt(totalTanpaEmin.persen)}%`
                  : ""}
              </summary>
              <div className="mt-2 overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">Wilayah</th>
                      <th className="px-3 py-2 text-right font-medium">Salur (kWh)</th>
                      <th className="px-3 py-2 text-right font-medium">Jual (kWh)</th>
                      <th className="px-3 py-2 text-right font-medium">Susut (kWh)</th>
                      <th className="px-3 py-2 text-right font-medium">Susut %</th>
                      <th className="px-3 py-2 text-right font-medium">I2R %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barisUlpTanpaEmin.map((b) => (
                      <tr key={b.wilayah} className="border-t">
                        <td className="px-3 py-1.5 font-medium text-slate-700">{b.wilayah}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                          {fmt(b.salur)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                          {fmt(b.jual)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
                          {fmt(b.susutKwh)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right font-semibold tabular-nums text-slate-700">
                          {fmt(b.persen)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-slate-500">
                          {fmt(b.persenI2r)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}

          {/* Tren susut bulanan */}
          {data.tren.realisasi.some((n) => n !== null && n > 0) && (
            <details className="mt-3">
              <summary className="cursor-pointer text-[11px] font-medium text-slate-500">
                Tren susut % bulanan {data.tahun} (dari SIMPEL-S)
              </summary>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {data.tren.realisasi.map((n, i) =>
                  n !== null && n > 0 ? (
                    <span
                      key={i}
                      className="rounded-md border bg-slate-50 px-2 py-1 text-[11px] tabular-nums text-slate-700"
                    >
                      {NAMA_BULAN_SINGKAT[i]} <span className="font-semibold">{fmt(n)}</span>%
                    </span>
                  ) : null
                )}
              </div>
            </details>
          )}
        </div>
      ) : null}
    </section>
  );
}
