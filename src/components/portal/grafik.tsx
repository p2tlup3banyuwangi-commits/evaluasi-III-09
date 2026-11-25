"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CalendarRange, Layers, PieChart as PieIcon, Scale } from "lucide-react";
import { KATEGORI_NAMA, KATEGORI_WARNA } from "@/lib/evaluasi";
import { formatAngka, formatRupiah, formatRupiahRingkas } from "@/lib/format";
import { LaporanDetail, LaporanRingkas } from "@/lib/types";
import { NAMA_BULAN } from "@/lib/format";

const NAVY = "#0f172a";
const KUNING = "#FFD400";

function rpMiliar(n: number): string {
  return `Rp ${(n / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
}
function kwhJuta(n: number): string {
  return `${(n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} GWh`;
}

export interface DataKategori {
  kategori: string;
  nama: string;
  warna: string;
  jumlah: number;
  pelanggan: number;
  kwh: number;
  lpbJumlah: number;
  pascaJumlah: number;
  lpbPlg: number;
  pascaPlg: number;
}

export function ambilDataKategori(detail: LaporanDetail): DataKategori[] {
  const totalLap1 = detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL");
  const lpb = detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "LPB");
  const pasca = detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "PASCA");
  const sub = (b: typeof totalLap1) =>
    new Map(b?.baris.filter((r) => r.jenisBaris === "subtotal").map((r) => [r.kategori!, r]));
  const st = sub(totalLap1);
  const sl = sub(lpb);
  const sp = sub(pasca);
  return Object.keys(KATEGORI_NAMA)
    .filter((k) => st.has(k))
    .map((k) => {
      const s = st.get(k)!;
      return {
        kategori: k,
        nama: KATEGORI_NAMA[k],
        warna: KATEGORI_WARNA[k],
        jumlah: s.jumlah ?? 0,
        pelanggan: s.pelanggan ?? 0,
        kwh: s.kwh ?? 0,
        lpbJumlah: sl.get(k)?.jumlah ?? 0,
        pascaJumlah: sp.get(k)?.jumlah ?? 0,
        lpbPlg: sl.get(k)?.pelanggan ?? 0,
        pascaPlg: sp.get(k)?.pelanggan ?? 0,
      };
    })
    .filter((d) => d.jumlah > 0 || d.pelanggan > 0);
}

function Judul({ ikon, teks, anak }: { ikon: React.ReactNode; teks: string; anak?: string }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-2">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD400]/20 text-[#8a6d00]">
          {ikon}
        </div>
        <div>
          <h3 className="text-sm font-bold leading-tight sm:text-base">{teks}</h3>
          {anak && <p className="text-xs text-muted-foreground">{anak}</p>}
        </div>
      </div>
    </div>
  );
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
  fontSize: 12,
};

/** Donut komposisi pendapatan per golongan */
export function GrafikKomposisi({ detail }: { detail: LaporanDetail }) {
  const data = ambilDataKategori(detail).filter((d) => d.jumlah > 0);
  const total = data.reduce((a, b) => a + b.jumlah, 0);
  if (total === 0) return null;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <Judul ikon={<PieIcon className="h-4 w-4" />} teks="Komposisi Pendapatan per Golongan" anak="kelompok tarif S, R, B, I, P, T, C, L" />
      <div className="grid gap-2 sm:grid-cols-[220px_1fr] sm:items-center">
        <div className="relative h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="jumlah"
                nameKey="nama"
                innerRadius={58}
                outerRadius={88}
                paddingAngle={2}
                strokeWidth={0}
              >
                {data.map((d) => (
                  <Cell key={d.kategori} fill={d.warna} />
                ))}
              </Pie>
              <ReTooltip
                contentStyle={tooltipStyle}
                formatter={(value: number, name: string) => [formatRupiah(value), name]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Total</p>
            <p className="text-sm font-bold tabular-nums sm:text-base">{formatRupiahRingkas(total)}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          {[...data]
            .sort((a, b) => b.jumlah - a.jumlah)
            .map((d) => (
              <div key={d.kategori} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.warna }} />
                <span className="w-28 shrink-0 font-medium">{d.nama}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(100 * d.jumlah) / total}%`, background: d.warna }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right font-semibold tabular-nums">
                  {((100 * d.jumlah) / total).toFixed(1)}%
                </span>
                <span className="w-20 shrink-0 text-right text-muted-foreground tabular-nums">
                  {rpMiliar(d.jumlah)}
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

/** Bar horizontal: pendapatan per golongan detail (top 10) */
export function GrafikTopGolongan({ detail }: { detail: LaporanDetail }) {
  const totalLap1 = detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL");
  const data = (totalLap1?.baris ?? [])
    .filter((b) => b.jenisBaris === "detail" && (b.jumlah ?? 0) > 0)
    .sort((a, b) => (b.jumlah ?? 0) - (a.jumlah ?? 0))
    .slice(0, 10)
    .map((b) => ({
      label: b.label.replace(/\s+/g, " "),
      jumlah: b.jumlah ?? 0,
      kwh: b.kwh ?? 0,
      warna: KATEGORI_WARNA[b.kategori ?? ""] ?? NAVY,
    }));
  if (data.length === 0) return null;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <Judul ikon={<BarChart3 className="h-4 w-4" />} teks="10 Golongan Tarif Teratas" anak="berdasarkan pendapatan rupiah (laporan 1, golongan detail)" />
      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 60, left: 8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
            <XAxis type="number" tickFormatter={(v) => (v / 1e9).toFixed(0) + " M"} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 10.5 }} axisLine={false} tickLine={false} />
            <ReTooltip
              contentStyle={tooltipStyle}
              formatter={(value: number, name, item) =>
                name === "jumlah"
                  ? [formatRupiah(value), "Pendapatan"]
                  : [formatAngka(value) + " kWh", "Pemakaian"]
              }
            />
            <Bar dataKey="jumlah" radius={[0, 6, 6, 0]} barSize={16}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.warna} />
              ))}
              <LabelList
                dataKey="jumlah"
                position="right"
                formatter={(v: number) => rpMiliar(v)}
                style={{ fontSize: 10, fill: "#334155" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** LPB vs PASCA per golongan */
export function GrafikLpbPasca({ detail }: { detail: LaporanDetail }) {
  const data = ambilDataKategori(detail)
    .filter((d) => d.jumlah > 0)
    .map((d) => ({
      nama: d.nama,
      LPB: d.lpbJumlah,
      PASCA: d.pascaJumlah,
    }));
  const totL = data.reduce((a, b) => a + b.LPB, 0);
  const totP = data.reduce((a, b) => a + b.PASCA, 0);
  if (totL + totP === 0) return null;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <Judul
        ikon={<Layers className="h-4 w-4" />}
        teks="Prabayar (LPB) vs Pascabayar"
        anak={`total LPB ${rpMiliar(totL)} · total pasca ${rpMiliar(totP)}`}
      />
      <div style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="nama" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={(v) => (v >= 1e9 ? (v / 1e9).toFixed(0) + " M" : (v / 1e6).toFixed(0) + " jt")}
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <ReTooltip contentStyle={tooltipStyle} formatter={(v: number, n) => [formatRupiah(v), n]} />
            <Bar dataKey="LPB" name="LPB" fill="#f59e0b" radius={[5, 5, 0, 0]} barSize={26} />
            <Bar dataKey="PASCA" name="Pascabayar" fill="#2563eb" radius={[5, 5, 0, 0]} barSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Porsi pendapatan: LPB {((100 * totL) / (totL + totP)).toFixed(1)}% · Pascabayar {((100 * totP) / (totL + totP)).toFixed(1)}%
      </p>
    </div>
  );
}

/** Rata-rata per golongan dari Laporan 2 */
export function GrafikRataRata({ detail }: { detail: LaporanDetail }) {
  const totalLap2 = detail.bagian.find((b) => b.tipe === "LAP2" && b.jenis === "TOTAL");
  const data = (totalLap2?.baris ?? [])
    .filter((b) => b.jenisBaris === "subtotal" && (b.rpPerKwh ?? 0) > 0)
    .map((b) => ({
      nama: KATEGORI_NAMA[b.kategori!] ?? b.kategori,
      rpPerKwh: Math.round(b.rpPerKwh ?? 0),
      kwhPerPel: Math.round(b.kwhPerPel ?? 0),
      jamNyala: Math.round(b.jamNyala ?? 0),
      warna: KATEGORI_WARNA[b.kategori ?? ""] ?? NAVY,
    }));
  if (data.length === 0) return null;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <Judul ikon={<Scale className="h-4 w-4" />} teks="Rata-Rata per Golongan" anak="tarif efektif Rp/kWh dan pemakaian kWh/pelanggan (laporan 2)" />
      <div className="grid gap-4 md:grid-cols-2">
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="nama" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
              <ReTooltip contentStyle={tooltipStyle} formatter={(v: number) => [`Rp ${formatAngka(v)}/kWh`, "Tarif efektif"]} />
              <Bar dataKey="rpPerKwh" name="Rp/kWh" radius={[5, 5, 0, 0]} barSize={22}>
                {data.map((d, i) => (
                  <Cell key={i} fill={d.warna} />
                ))}
                <LabelList dataKey="rpPerKwh" position="top" style={{ fontSize: 9.5, fill: "#334155" }} formatter={(v: number) => formatAngka(v)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="nama" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
              <ReTooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${formatAngka(v)} kWh/pelanggan`, "Pemakaian"]} />
              <Bar dataKey="kwhPerPel" name="kWh/pelanggan" fill="#f59e0b" radius={[5, 5, 0, 0]} barSize={22}>
                <LabelList dataKey="kwhPerPel" position="top" style={{ fontSize: 9.5, fill: "#334155" }} formatter={(v: number) => formatAngka(v)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

/** Tren antar bulan dari daftar laporan */
export function GrafikTren({ laporans, bulanAktif }: { laporans: LaporanRingkas[]; bulanAktif: string }) {
  const data = [...laporans]
    .sort((a, b) => a.tahun * 12 + a.bulan - (b.tahun * 12 + b.bulan))
    .map((l) => ({
      label: NAMA_BULAN[l.bulan - 1].slice(0, 3) + " " + String(l.tahun).slice(2),
      pendapatan: Math.round((l.total.jumlah ?? 0) / 1e9 * 10) / 10,
      kwh: Math.round((l.total.kwh ?? 0) / 1e6 * 10) / 10,
      aktif: `${NAMA_BULAN[l.bulan - 1]} ${l.tahun}` === bulanAktif,
    }));
  if (data.length < 2) {
    return (
      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <Judul ikon={<CalendarRange className="h-4 w-4" />} teks="Tren Bulanan" anak="butuh minimal 2 periode" />
        <div className="flex h-[180px] items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
          Unggah laporan bulan berikutnya untuk melihat tren pendapatan &amp; pemakaian antar bulan.
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <Judul ikon={<CalendarRange className="h-4 w-4" />} teks="Tren Bulanan" anak="pendapatan (Rp miliar, batang kuning) dan pemakaian (GWh, garis)" />
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="l" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={36} tickFormatter={(v) => v + " M"} />
            <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => v + " G"} />
            <ReTooltip
              contentStyle={tooltipStyle}
              formatter={(v: number, n) => (n === "Pendapatan" ? [`Rp ${v} miliar`, n] : [`${v} GWh`, n])}
            />
            <Bar yAxisId="l" dataKey="pendapatan" name="Pendapatan" fill={KUNING} radius={[5, 5, 0, 0]} barSize={30} stroke="#e0b800" />
            <Line yAxisId="r" type="monotone" dataKey="kwh" name="Pemakaian" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4, fill: "#2563eb" }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Kumulatif tahun berjalan + catatan LPB dari EIS */
export function KumulatifPanel({ detail }: { detail: LaporanDetail }) {
  const totalLap2 = detail.bagian.find((b) => b.tipe === "LAP2" && b.jenis === "TOTAL");
  const g2 = totalLap2?.baris.find((b) => b.jenisBaris === "total");
  const eis = detail.eis;
  if (!g2 && !eis) return null;
  const ytdJumlah = g2?.jumlahYtd ?? eis?.ytdIniTot ?? 0;
  const ytdKwh = g2?.kwhYtd ?? eis?.ytdIniKwh ?? 0;
  const ytdLalu = eis?.ytdLaluTot;
  const tambahan = ytdLalu ? ytdJumlah - ytdLalu : null;

  const items: { label: string; nilai: string; sub?: string }[] = [
    {
      label: "Pendapatan kumulatif s/d " + NAMA_BULAN[detail.bulan - 1],
      nilai: formatRupiahRingkas(ytdJumlah),
      sub: formatRupiah(ytdJumlah),
    },
    {
      label: "Pemakaian kumulatif",
      nilai: kwhJuta(ytdKwh),
      sub: formatAngka(ytdKwh) + " kWh",
    },
  ];
  if (tambahan !== null) {
    items.push({
      label: "Penambahan bulan ini (dari catatan EIS)",
      nilai: rpMiliar(tambahan),
      sub: `kumulatif bulan lalu ${rpMiliar(ytdLalu ?? 0)}`,
    });
  }
  if (eis?.penerimaanRealTot) {
    items.push({
      label: "Penerimaan real token LPB (EIS)",
      nilai: formatRupiahRingkas(eis.penerimaanRealTot),
      sub: eis.saldoDiMukaTot ? `saldo penerimaan di muka ${formatRupiahRingkas(eis.saldoDiMukaTot)}` : undefined,
    });
  }
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <Judul ikon={<Layers className="h-4 w-4" />} teks="Kumulatif Tahun Berjalan" anak="jumlah s/d akhir bulan ini (laporan 2 & EIS)" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => (
          <div key={it.label} className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] leading-tight text-muted-foreground">{it.label}</p>
            <p className="mt-1 text-lg font-bold tabular-nums">{it.nilai}</p>
            {it.sub && <p className="text-[11px] text-muted-foreground tabular-nums">{it.sub}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
