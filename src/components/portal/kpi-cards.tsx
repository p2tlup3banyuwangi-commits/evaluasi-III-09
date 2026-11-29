"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BatteryCharging,
  Gauge,
  Minus,
  Target as TargetIcon,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatAngka, formatRupiah, formatRupiahRingkas, NAMA_BULAN } from "@/lib/format";
import { deltaPct } from "@/lib/evaluasi";
import { LaporanDetail, LaporanRingkas } from "@/lib/types";

interface KpiCardsProps {
  detail: LaporanDetail;
  sebelumnya: LaporanRingkas | null;
  targetBulan: number | null;
  targetYtd: number | null;
}

function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return null;
  const naik = pct >= 0;
  const Icon = Math.abs(pct) < 0.05 ? Minus : naik ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
        Math.abs(pct) < 0.05
          ? "bg-slate-100 text-slate-600"
          : naik
            ? "bg-emerald-100 text-emerald-700"
            : "bg-red-100 text-red-700"
      }`}
    >
      <Icon className="h-3 w-3" />
      {pct.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
    </span>
  );
}

function KpiCard({
  ikon,
  label,
  nilai,
  sub,
  delta,
  children,
}: {
  ikon: React.ReactNode;
  label: string;
  nilai: string;
  sub?: string;
  delta?: number | null;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#FFD400]/35 to-[#FFD400]/10 text-[#8a6d00]">
          {ikon}
        </div>
      </div>
      <p className="mt-2 text-xl font-bold tabular-nums leading-tight sm:text-2xl">{nilai}</p>
      <div className="mt-1 flex items-center gap-2">
        {sub && <p className="text-xs text-muted-foreground tabular-nums">{sub}</p>}
        {delta !== undefined && <Delta pct={delta ?? null} />}
      </div>
      {children}
    </div>
  );
}

export function KpiCards({ detail, sebelumnya, targetBulan, targetYtd }: KpiCardsProps) {
  const totalLap1 = detail.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL");
  const g = totalLap1?.baris.find((b) => b.jenisBaris === "total");
  const totalLap2 = detail.bagian.find((b) => b.tipe === "LAP2" && b.jenis === "TOTAL");
  const g2 = totalLap2?.baris.find((b) => b.jenisBaris === "total");

  const jumlah = g?.jumlah ?? null;
  const kwh = g?.kwh ?? null;
  const plg = g?.pelanggan ?? null;
  const daya = g?.daya ?? null;

  const prev = sebelumnya?.total ?? null;
  const jumlahLalu = prev?.jumlah ?? null;
  const kwhLalu = prev?.kwh ?? null;
  const plgLalu = prev?.pelanggan ?? null;
  const rpkwhLalu = prev?.rpPerKwh ?? null;

  const capaian = targetBulan && jumlah ? Math.min(150, 100 * jumlah / targetBulan) : null;
  const capaianYtd = targetYtd && g2?.jumlahYtd ? Math.min(150, 100 * g2.jumlahYtd / targetYtd) : null;
  const kwhY = kwh ?? 0;
  const kwhNilai =
    kwhY >= 1e6
      ? `${(kwhY / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} GWh`
      : `${formatAngka(kwhY)} kWh`;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <KpiCard
        ikon={<Wallet className="h-4 w-4" />}
        label="Pendapatan Bulan Ini"
        nilai={formatRupiahRingkas(jumlah ?? 0)}
        sub={formatRupiah(jumlah ?? 0)}
        delta={deltaPct(jumlah, jumlahLalu)}
      >
        {capaian !== null && (
          <div className="mt-2">
            <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <TargetIcon className="h-3 w-3" /> Capaian target
              </span>
              <span className="font-semibold tabular-nums">{capaian.toFixed(1)}%</span>
            </div>
            <Progress value={Math.min(100, capaian)} className="h-1.5" />
          </div>
        )}
      </KpiCard>

      <KpiCard
        ikon={<Users className="h-4 w-4" />}
        label="Pelanggan"
        nilai={formatAngka(plg ?? 0)}
        sub="pelanggan terlayani"
        delta={deltaPct(plg, plgLalu)}
      />

      <KpiCard
        ikon={<Zap className="h-4 w-4" />}
        label="Pemakaian kWh"
        nilai={kwhNilai}
        sub={`${formatAngka(kwh ?? 0)} kWh`}
        delta={deltaPct(kwh, kwhLalu)}
      />

      <KpiCard
        ikon={<Gauge className="h-4 w-4" />}
        label="Tarif Efektif"
        nilai={jumlah && kwh ? `Rp ${Math.round(jumlah / kwh).toLocaleString("id-ID")}` : "-"}
        sub="rupiah per kWh"
        delta={deltaPct(jumlah && kwh ? jumlah / kwh : null, rpkwhLalu)}
      />

      <KpiCard
        ikon={<Activity className="h-4 w-4" />}
        label="Daya Teraan"
        nilai={`${((daya ?? 0) / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MVA`}
        sub={`rata-rata ${plg ? Math.round((daya ?? 0) / plg).toLocaleString("id-ID") + " VA/pelanggan" : "-"}`}
      />

      <KpiCard
        ikon={<BatteryCharging className="h-4 w-4" />}
        label="Kumulatif Tahun Ini"
        nilai={formatRupiahRingkas(g2?.jumlahYtd ?? null)}
        sub={
          g2?.kwhYtd
            ? `${((g2.kwhYtd) / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} GWh s/d ${NAMA_BULAN[detail.bulan - 1]}`
            : undefined
        }
      >
        {capaianYtd !== null && (
          <div className="mt-2">
            <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <TargetIcon className="h-3 w-3" /> vs target kumulatif
              </span>
              <span className="font-semibold tabular-nums">{capaianYtd.toFixed(1)}%</span>
            </div>
            <Progress value={Math.min(100, capaianYtd)} className="h-1.5" />
          </div>
        )}
      </KpiCard>
    </div>
  );
}
