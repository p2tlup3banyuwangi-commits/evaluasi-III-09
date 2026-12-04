"use client";

/** Bilah pemilih periode GLOBAL — Bulan dan Tahun dipilih TERPISAH.
 *  Semua data terhubung (Laporan AP2T, Google Sheets, SIMPEL-S) mengikuti
 *  periode yang dipilih di sini. */
import { CalendarDays, Info } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { NAMA_BULAN } from "@/lib/format";

interface PeriodeBarProps {
  bulan: number;
  tahun: number;
  tahunTersedia: number[];
  onChange: (bulan: number, tahun: number) => void;
  /** Penanda data sumber yang ikut periode (mis. "AP2T · Sheets · SIMPEL-S") */
  sumber?: string[];
}

export function PeriodeBar({ bulan, tahun, tahunTersedia, onChange, sumber }: PeriodeBarProps) {
  const daftarTahun =
    tahunTersedia.length > 0
      ? [...new Set([...tahunTersedia, tahun, new Date().getFullYear()])].sort((a, b) => b - a)
      : [tahun];

  return (
    <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD400]/20 text-[#8a6d00]">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold leading-tight">
            Periode Data — {NAMA_BULAN[bulan - 1]} {tahun}
          </p>
          <p className="text-xs text-muted-foreground">
            Semua data terhubung mengikuti periode ini
            {sumber && sumber.length > 0 ? `: ${sumber.join(" · ")}` : ""}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="hidden text-muted-foreground sm:inline-flex">
                <Info className="h-3.5 w-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-[240px] text-xs">
              Pilih Bulan dan Tahun secara terpisah. Dashboard AP2T, Google Sheets, dan SIMPEL-S
              akan menampilkan data periode yang sama.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Pemilih BULAN — terpisah */}
        <Select
          value={String(bulan)}
          onValueChange={(v) => onChange(Number(v), tahun)}
        >
          <SelectTrigger
            aria-label="Pilih bulan"
            className="w-[150px] bg-[#0f172a] text-white hover:bg-[#1e293b]"
          >
            <SelectValue placeholder="Bulan" />
          </SelectTrigger>
          <SelectContent>
            {NAMA_BULAN.map((n, i) => (
              <SelectItem key={n} value={String(i + 1)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Pemilih TAHUN — terpisah */}
        <Select
          value={String(tahun)}
          onValueChange={(v) => onChange(bulan, Number(v))}
        >
          <SelectTrigger
            aria-label="Pilih tahun"
            className="w-[110px] bg-[#0f172a] text-white hover:bg-[#1e293b]"
          >
            <SelectValue placeholder="Tahun" />
          </SelectTrigger>
          <SelectContent>
            {daftarTahun.map((t) => (
              <SelectItem key={t} value={String(t)}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
