"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Gauge,
  TrendingUp,
  TrendingDown,
  Target as TargetIcon,
  Trophy,
  CircleAlert,
  Lightbulb,
  SlidersHorizontal,
} from "lucide-react";
import {
  NAMA_BULAN,
  formatAngka,
  formatRupiah,
  formatRupiahRingkas,
} from "@/lib/format";
import type { Laporan } from "@/lib/types";

export interface TargetItem {
  id: string;
  bulan: number;
  tahun: number;
  nilai: number;
}

interface EvaluasiPanelProps {
  laporanList: Laporan[];
  targets: TargetItem[];
  isAdmin: boolean;
  onOpenTarget: () => void;
}

function capaianColor(p: number | null): string {
  if (p === null) return "bg-slate-100 text-slate-600";
  if (p >= 100) return "bg-emerald-100 text-emerald-700";
  if (p >= 95) return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export function EvaluasiPanel({ laporanList, targets, isAdmin, onOpenTarget }: EvaluasiPanelProps) {
  const daftarTahun = useMemo(() => {
    const set = new Set<number>(laporanList.map((l) => l.tahun));
    if (set.size === 0) set.add(new Date().getFullYear());
    return [...set].sort((a, b) => b - a);
  }, [laporanList]);
  const [tahun, setTahun] = useState<number>(daftarTahun[0]);

  const targetMap = useMemo(() => {
    const m = new Map<number, number>();
    targets.filter((t) => t.tahun === tahun).forEach((t) => m.set(t.bulan, t.nilai));
    return m;
  }, [targets, tahun]);

  // Realisasi + capaian per bulan tahun terpilih
  const dataEvaluasi = useMemo(() => {
    const map = new Map<number, number>();
    laporanList
      .filter((l) => l.tahun === tahun)
      .forEach((l) => {
        const nilai = l.baris.reduce((a, b) => a + b.nilaiRekening, 0);
        map.set(l.bulan, (map.get(l.bulan) ?? 0) + nilai);
      });
    const urut = [...map.entries()].sort((a, b) => a[0] - b[0]);
    return urut.map(([bulan, realisasi], idx) => {
      const prevRealisasi = idx > 0 ? urut[idx - 1][1] : null;
      const target = targetMap.get(bulan) ?? null;
      const capaian = target && target > 0 ? (realisasi / target) * 100 : null;
      const mom = prevRealisasi && prevRealisasi > 0 ? ((realisasi - prevRealisasi) / prevRealisasi) * 100 : null;
      return { bulan, label: NAMA_BULAN[bulan - 1].slice(0, 3), realisasi, target, capaian, mom };
    });
  }, [laporanList, targetMap, tahun]);

  const adaTarget = targetMap.size > 0;

  const ytd = useMemo(() => {
    const realisasi = dataEvaluasi.reduce((a, d) => a + d.realisasi, 0);
    const target = dataEvaluasi.reduce((a, d) => a + (d.target ?? 0), 0);
    const capaian = target > 0 ? (realisasi / target) * 100 : null;
    return { realisasi, target, capaian };
  }, [dataEvaluasi]);

  const bulanTerbaik = (() => {
    const denganTarget = dataEvaluasi.filter((d) => d.capaian !== null);
    if (denganTarget.length > 0) {
      return { ...denganTarget.reduce((best, d) => ((d.capaian ?? 0) > (best.capaian ?? 0) ? d : best)) };
    }
    if (dataEvaluasi.length === 0) return null;
    return { ...dataEvaluasi.reduce((best, d) => (d.realisasi > best.realisasi ? d : best)) };
  })();

  const terakhir = dataEvaluasi[dataEvaluasi.length - 1];

  // Analisis per golongan: bulan terakhir vs bulan sebelumnya
  const analisisGolongan = useMemo(() => {
    if (dataEvaluasi.length === 0) return [];
    const bulanKini = terakhir.bulan;
    const bulanLalu = dataEvaluasi.length > 1 ? dataEvaluasi[dataEvaluasi.length - 2].bulan : null;

    const nilaiBulan = (bulan: number) => {
      const m = new Map<string, number>();
      laporanList
        .filter((l) => l.tahun === tahun && l.bulan === bulan)
        .forEach((l) => l.baris.forEach((b) => m.set(b.golongan, (m.get(b.golongan) ?? 0) + b.nilaiRekening)));
      return m;
    };

    const kini = nilaiBulan(bulanKini);
    const lalu = bulanLalu !== null ? nilaiBulan(bulanLalu) : new Map<string, number>();
    const totalKini = [...kini.values()].reduce((a, b) => a + b, 0);

    return [...kini.entries()]
      .map(([golongan, nilai]) => {
        const prev = lalu.get(golongan) ?? 0;
        const perubahan = prev > 0 ? ((nilai - prev) / prev) * 100 : null;
        return { golongan, nilai, prev, perubahan, share: totalKini ? (nilai / totalKini) * 100 : 0 };
      })
      .sort((a, b) => b.nilai - a.nilai);
  }, [laporanList, dataEvaluasi, tahun, terakhir]);

  // Ringkasan naratif otomatis (bahan rapat evaluasi)
  const insight = useMemo(() => {
    const hasil: string[] = [];
    if (ytd.capaian !== null) {
      const selisih = ytd.realisasi - ytd.target;
      const posisi = ytd.capaian >= 100 ? "melampaui" : "masih di bawah";
      hasil.push(
        `Realisasi ${tahun} terakumulasi ${formatRupiahRingkas(ytd.realisasi)} atau ${ytd.capaian.toFixed(1)}% dari target ${formatRupiahRingkas(ytd.target)} — ${posisi} target${selisih >= 0 ? ` (surplus ${formatRupiahRingkas(selisih)})` : ` (kurang ${formatRupiahRingkas(Math.abs(selisih))})`}.`
      );
    }
    if (terakhir?.capaian !== null && terakhir?.capaian !== undefined) {
      hasil.push(
        `Bulan ${NAMA_BULAN[terakhir.bulan - 1]} mencapai ${terakhir.capaian.toFixed(1)}% dari target bulanan (${formatRupiahRingkas(terakhir.realisasi)} dari ${formatRupiahRingkas(terakhir.target ?? 0)}).`
      );
    }
    if (terakhir?.mom !== null && terakhir?.mom !== undefined) {
      hasil.push(
        `Pertumbuhan bulan terakhir ${terakhir.mom >= 0 ? "+" : ""}${terakhir.mom.toFixed(1)}% dibanding bulan sebelumnya.`
      );
    }
    if (analisisGolongan.length > 0) {
      const terbesar = analisisGolongan[0];
      hasil.push(
        `Kontributor pendapatan terbesar pada ${NAMA_BULAN[terakhir.bulan - 1]}: ${terbesar.golongan} (${terbesar.share.toFixed(1)}% dari total).`
      );
      const turun = analisisGolongan.filter((g) => g.perubahan !== null && g.perubahan < 0).sort((a, b) => (a.perubahan ?? 0) - (b.perubahan ?? 0))[0];
      if (turun) {
        hasil.push(`Perlu perhatian: golongan ${turun.golongan} turun ${Math.abs(turun.perubahan ?? 0).toFixed(1)}% dibanding bulan sebelumnya (−${formatRupiahRingkas(turun.prev - turun.nilai)}).`);
      }
    }
    if (bulanTerbaik?.capaian != null) {
      hasil.push(`Capaian terbaik tahun ${tahun}: bulan ${NAMA_BULAN[bulanTerbaik.bulan - 1]} (${bulanTerbaik.capaian.toFixed(1)}%).`);
    }
    if (!adaTarget) {
      hasil.push("Target belum diatur — isi target bulanan agar capaian dan selisih dapat dievaluasi.");
    }
    return hasil;
  }, [ytd, terakhir, analisisGolongan, bulanTerbaik, adaTarget, tahun]);

  if (dataEvaluasi.length === 0) {
    return (
      <div className="rounded-2xl border bg-white p-8 text-center text-sm text-muted-foreground">
        Belum ada laporan untuk tahun {tahun}. Upload laporan terlebih dahulu pada tab Dashboard.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pemilih tahun + tombol target */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Tahun evaluasi:</span>
          <Select value={String(tahun)} onValueChange={(v) => setTahun(Number(v))}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {daftarTahun.map((t) => (
                <SelectItem key={t} value={String(t)}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {isAdmin && (
          <Button variant="outline" onClick={onOpenTarget} className="border-[#0f172a] text-[#0f172a] hover:bg-[#0f172a] hover:text-[#FFD400]">
            <SlidersHorizontal className="mr-2 h-4 w-4" /> Atur Target Bulanan
          </Button>
        )}
      </div>

      {!adaTarget && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Target bulanan belum diatur{isAdmin ? " — klik \u201cAtur Target Bulanan\u201d untuk mulai." : " — minta admin mengisinya agar capaian bisa dihitung."}
        </div>
      )}

      {/* Kartu ringkasan evaluasi */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-[#FFD400]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Gauge className="h-4 w-4 text-amber-500" /> Capaian YTD
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${ytd.capaian !== null && ytd.capaian >= 100 ? "text-emerald-600" : ""}`}>
              {ytd.capaian !== null ? `${ytd.capaian.toFixed(1)}%` : "-"}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatRupiahRingkas(ytd.realisasi)} / target {formatRupiahRingkas(ytd.target)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#0f172a]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <TargetIcon className="h-4 w-4 text-amber-500" /> Selisih vs Target
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${ytd.realisasi >= ytd.target && ytd.target > 0 ? "text-emerald-600" : ytd.target > 0 ? "text-red-600" : ""}`}>
              {ytd.target > 0 ? formatRupiahRingkas(ytd.realisasi - ytd.target) : "-"}
            </p>
            <p className="text-xs text-muted-foreground">Akumulasi seluruh bulan berjalan</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#FFD400]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              {terakhir?.mom !== null && terakhir?.mom !== undefined && terakhir.mom < 0 ? (
                <TrendingDown className="h-4 w-4 text-red-500" />
              ) : (
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              )}
              Pertumbuhan MoM
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {terakhir?.mom !== null && terakhir?.mom !== undefined
                ? `${terakhir.mom >= 0 ? "+" : ""}${terakhir.mom.toFixed(1)}%`
                : "-"}
            </p>
            <p className="text-xs text-muted-foreground">{terakhir ? NAMA_BULAN[terakhir.bulan - 1] : "-"}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#0f172a]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Trophy className="h-4 w-4 text-amber-500" /> Bulan Terbaik
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {bulanTerbaik ? NAMA_BULAN[bulanTerbaik.bulan - 1].slice(0, 3) : "-"}
            </p>
            <p className="text-xs text-muted-foreground">
              {bulanTerbaik?.capaian != null
                ? `Capaian ${bulanTerbaik.capaian.toFixed(1)}%`
                : bulanTerbaik
                  ? formatRupiahRingkas(bulanTerbaik.realisasi)
                  : "-"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik target vs realisasi */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Target vs Realisasi Pendapatan {tahun}</CardTitle>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dataEvaluasi} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="rp" tick={{ fontSize: 11 }} tickFormatter={(v) => formatRupiahRingkas(Number(v))} width={72} />
              <YAxis yAxisId="pct" orientation="right" tick={{ fontSize: 11 }} width={44} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                formatter={(v, name) =>
                  name === "Capaian" ? [`${Number(v).toFixed(1)}%`, name] : [formatRupiah(Number(v)), name]
                }
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="rp" dataKey="target" name="Target" fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} radius={[6, 6, 0, 0]} maxBarSize={40} />
              <Bar yAxisId="rp" dataKey="realisasi" name="Realisasi" fill="#FFD400" stroke="#0f172a" strokeWidth={1} radius={[6, 6, 0, 0]} maxBarSize={40} />
              {adaTarget && <Line yAxisId="pct" type="monotone" dataKey="capaian" name="Capaian" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} />}
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tabel evaluasi bulanan */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Evaluasi Bulanan {tahun}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bulan</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Realisasi</TableHead>
                <TableHead className="text-center">Capaian</TableHead>
                <TableHead className="text-right">Selisih</TableHead>
                <TableHead className="text-center">vs Bulan Lalu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataEvaluasi.map((d) => (
                <TableRow key={d.bulan}>
                  <TableCell className="font-medium">{NAMA_BULAN[d.bulan - 1]}</TableCell>
                  <TableCell className="text-right">{d.target ? formatRupiah(d.target) : "-"}</TableCell>
                  <TableCell className="text-right font-semibold">{formatRupiah(d.realisasi)}</TableCell>
                  <TableCell className="text-center">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${capaianColor(d.capaian)}`}>
                      {d.capaian !== null ? `${d.capaian.toFixed(1)}%` : "-"}
                    </span>
                  </TableCell>
                  <TableCell className={`text-right ${d.target && d.realisasi < d.target ? "text-red-600" : "text-emerald-600"}`}>
                    {d.target ? formatRupiahRingkas(d.realisasi - d.target) : "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    {d.mom !== null && d.mom !== undefined ? (
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${d.mom >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {d.mom >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {d.mom >= 0 ? "+" : ""}{d.mom.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Analisis golongan */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Kontribusi Golongan — {NAMA_BULAN[terakhir.bulan - 1]} {tahun}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {analisisGolongan.map((g) => (
                <div key={g.golongan}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{g.golongan}</span>
                    <span className="shrink-0 text-muted-foreground">{g.share.toFixed(1)}%</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#FFD400]"
                        style={{ width: `${Math.max(3, (g.share / (analisisGolongan[0]?.share || 100)) * 100)}%` }}
                      />
                    </div>
                    {g.perubahan !== null && (
                      <Badge variant="outline" className={`shrink-0 gap-1 text-xs ${g.perubahan >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {g.perubahan >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {g.perubahan >= 0 ? "+" : ""}{g.perubahan.toFixed(1)}%
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatRupiah(g.nilai)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Ringkasan otomatis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-amber-500" /> Ringkasan Evaluasi Otomatis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm leading-relaxed">
              {insight.map((t, i) => (
                <li key={i} className="flex gap-2 rounded-lg bg-slate-50 p-2.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFD400]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        Jumlah baris data golongan dievaluasi: {formatAngka(analisisGolongan.length)} golongan pada periode terakhir.
      </p>
    </div>
  );
}
