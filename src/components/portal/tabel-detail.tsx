"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, Printer, Table2, Columns3, RotateCcw } from "lucide-react";
import { KATEGORI_NAMA } from "@/lib/evaluasi";
import { LaporanDetail } from "@/lib/types";

interface Kolom {
  key: string;
  label: string;
  tipe?: "angka" | "rupiah";
  desimal?: boolean;
}

const KOLOM_LAP1: Kolom[] = [
  { key: "label", label: "Golongan Tarif" },
  { key: "pelanggan", label: "Pelanggan", tipe: "angka" },
  { key: "daya", label: "Daya (VA)", tipe: "angka" },
  { key: "kwh", label: "kWh Jumlah", tipe: "angka", desimal: true },
  { key: "kwhLwbp", label: "kWh LWBP", tipe: "angka", desimal: true },
  { key: "kwhWbp", label: "kWh WBP", tipe: "angka", desimal: true },
  { key: "kvarh", label: "kVarh", tipe: "angka" },
  { key: "biayaBeban", label: "Biaya Beban", tipe: "rupiah" },
  { key: "biayaKwh", label: "Biaya kWh", tipe: "rupiah" },
  { key: "biayaKvarh", label: "Biaya kVarh", tipe: "rupiah" },
  { key: "jumlah", label: "Jumlah (Rp)", tipe: "rupiah" },
];

const KOLOM_LAP2: Kolom[] = [
  { key: "label", label: "Golongan Tarif" },
  { key: "vaPerPel", label: "VA/Pel", tipe: "angka", desimal: true },
  { key: "kwhPerPel", label: "kWh/Pel", tipe: "angka", desimal: true },
  { key: "rpPerKwh", label: "Rp/kWh", tipe: "angka", desimal: true },
  { key: "jamNyala", label: "Jam Nyala", tipe: "angka", desimal: true },
  { key: "kwhYtd", label: "kWh s/d Bln Ini", tipe: "angka", desimal: true },
  { key: "bebanYtd", label: "Biaya Beban s/d", tipe: "rupiah" },
  { key: "kwhBiayaYtd", label: "Biaya kWh s/d", tipe: "rupiah" },
  { key: "jumlahYtd", label: "Jumlah s/d (Rp)", tipe: "rupiah" },
  { key: "rpPerKwhYtd", label: "Rp/kWh s/d", tipe: "angka", desimal: true },
];

const KOLOM_EIS: Kolom[] = [
  { key: "nomor", label: "No", tipe: "angka" },
  { key: "keterangan", label: "Keterangan" },
  { key: "jmlPlg", label: "Pelanggan", tipe: "angka" },
  { key: "jmlDaya", label: "Daya (VA)", tipe: "angka" },
  { key: "jmlKwh", label: "kWh", tipe: "angka", desimal: true },
  { key: "kelBkvarh", label: "kVarh", tipe: "angka" },
  { key: "rpBeban", label: "Rp Beban", tipe: "rupiah" },
  { key: "rpKwh", label: "Rp kWh", tipe: "rupiah" },
  { key: "rpKvarh", label: "Rp kVarh", tipe: "rupiah" },
  { key: "rpPtl", label: "Rp PTL / Tagihan", tipe: "rupiah" },
];

/** Kolom identitas baris — selalu tampil, tidak bisa dihilangkan. */
const WAJIB: Record<string, string[]> = {
  lap1: ["label"],
  lap2: ["label"],
  eis: ["nomor", "keterangan"],
};

/** Ceklis kolom: DEFAULT hanya Jumlah Pelanggan, VA, kWh, dan Rp Total. */
const DEFAULT_TAMPIL: Record<string, string[]> = {
  lap1: ["pelanggan", "daya", "kwh", "jumlah"],
  lap2: ["vaPerPel", "kwhPerPel", "rpPerKwh"],
  eis: ["jmlPlg", "jmlDaya", "jmlKwh", "rpPtl"],
};

function fmt(v: number | undefined | null, k: Kolom): string {
  if (v === undefined || v === null) return "";
  if (k.tipe === "rupiah") return Math.round(v).toLocaleString("id-ID");
  if (k.desimal) return v.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  return Math.round(v).toLocaleString("id-ID");
}

export function TabelDetail({ detail }: { detail: LaporanDetail }) {
  const [tab, setTab] = useState("lap1");
  const [jenis, setJenis] = useState("TOTAL");
  // Pilihan kolom per tab (ceklis). Kolom identitas (Golongan/No/Keterangan) selalu tampil.
  const [tampil, setTampil] = useState<Record<string, string[]>>(() => ({
    lap1: [...DEFAULT_TAMPIL.lap1],
    lap2: [...DEFAULT_TAMPIL.lap2],
    eis: [...DEFAULT_TAMPIL.eis],
  }));

  const bagian = useMemo(() => {
    const tipe = tab === "lap1" ? "LAP1" : tab === "lap2" ? "LAP2" : null;
    if (!tipe) return null;
    return detail.bagian.find((b) => b.tipe === tipe && b.jenis === jenis) ?? null;
  }, [detail, tab, jenis]);

  const kolomSemua: Kolom[] =
    tab === "lap1" ? KOLOM_LAP1 : tab === "lap2" ? KOLOM_LAP2 : KOLOM_EIS;
  const kolomWajib = WAJIB[tab] ?? ["label"];
  const daftarTampil = tampil[tab] ?? DEFAULT_TAMPIL[tab];

  // Kolom yang benar-benar dirender: wajib + yang dicentang pengguna.
  const kolom = useMemo(
    () => kolomSemua.filter((k) => kolomWajib.includes(k.key) || daftarTampil.includes(k.key)),
    [kolomSemua, kolomWajib, daftarTampil]
  );
  const bisaDipilih = kolomSemua.filter((k) => !kolomWajib.includes(k.key));

  const baris = useMemo(() => {
    if (tab === "eis") return detail.eis?.baris ?? [];
    return bagian?.baris ?? [];
  }, [tab, bagian, detail]);

  function gantiKolom(key: string, cek: boolean) {
    setTampil((p) => {
      const aktif = new Set(p[tab] ?? []);
      if (cek) aktif.add(key);
      else aktif.delete(key);
      return { ...p, [tab]: [...aktif] };
    });
  }
  function pilihSemua() {
    setTampil((p) => ({ ...p, [tab]: bisaDipilih.map((k) => k.key) }));
  }
  function resetDefault() {
    setTampil((p) => ({ ...p, [tab]: [...DEFAULT_TAMPIL[tab]] }));
  }

  function unduhCsv() {
    const head = kolom.map((k) => k.label).join(";");
    const barisRec = baris as unknown as Record<string, unknown>[];
    const lines = barisRec.map((b) =>
      kolom
        .map((k) => {
          const v = b[k.key];
          if (v === undefined || v === null) return "";
          if (typeof v === "number") return fmt(v, k);
          return String(v).replace(/;/g, ",");
        })
        .join(";"),
    );
    const csv = "\uFEFF" + [head, ...lines].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `detail-${tab}-${jenis}-${detail.bulan}-${detail.tahun}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD400]/20 text-[#8a6d00]">
            <Table2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold leading-tight sm:text-base">Tabel Detail Laporan</h3>
            <p className="text-xs text-muted-foreground">
              baris asli hasil pembacaan Excel · pilih kolom lewat ceklis
            </p>
          </div>
        </div>
        <div className="no-print flex items-center gap-2">
          {tab !== "eis" && (
            <Select value={jenis} onValueChange={setJenis}>
              <SelectTrigger className="h-9 w-[130px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TOTAL">TOTAL</SelectItem>
                <SelectItem value="LPB">LPB</SelectItem>
                <SelectItem value="PASCA">PASCA</SelectItem>
              </SelectContent>
            </Select>
          )}
          {/* Ceklis kolom tabel */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" title="Pilih kolom yang ditampilkan">
                <Columns3 className="mr-1.5 h-3.5 w-3.5" /> Kolom
                <span className="ml-1 rounded-full bg-[#FFD400]/30 px-1.5 text-[10px] font-semibold text-[#6b5500]">
                  {kolom.length}/{kolomSemua.length}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-3">
              <p className="mb-2 text-xs font-bold text-slate-700">Tampilkan Kolom</p>
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {bisaDipilih.map((k) => (
                  <label
                    key={k.key}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-slate-50"
                  >
                    <Checkbox
                      checked={daftarTampil.includes(k.key)}
                      onCheckedChange={(v) => gantiKolom(k.key, v === true)}
                    />
                    <span className="text-slate-700">{k.label}</span>
                  </label>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between border-t pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={pilihSemua}
                >
                  Pilih semua
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={resetDefault}
                >
                  <RotateCcw className="mr-1 h-3 w-3" /> Default
                </Button>
              </div>
              <p className="mt-1 text-[10px] leading-tight text-muted-foreground">
                Default: Jumlah Pelanggan, VA, kWh, dan Rp Total saja.
              </p>
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="sm" onClick={unduhCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-3.5 w-3.5" /> Cetak
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-3 grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="lap1" className="text-xs">Laporan 1 (Mutlak)</TabsTrigger>
          <TabsTrigger value="lap2" className="text-xs">Laporan 2 (Rata-rata)</TabsTrigger>
          <TabsTrigger value="eis" className="text-xs">EIS III-07</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "eis" && !detail.eis ? (
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
          File EIS TUL III-07 belum diunggah untuk periode ini.
        </div>
      ) : (
        /* Tampil penuh: semua baris terlihat tanpa scrollbar vertikal.
           Hanya scroll horizontal otomatis bila layar terlalu sempit. */
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="bg-slate-900 text-left text-[11px] uppercase text-white">
              <tr>
                {kolom.map((k) => (
                  <th key={k.key} className={`whitespace-nowrap px-2.5 py-2 ${k.key !== "label" && k.key !== "keterangan" ? "text-right" : ""}`}>
                    {k.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y bg-white">
              {tab === "eis"
                ? (baris as unknown as Record<string, unknown>[]).map((b, i) => (
                    <tr
                      key={i}
                      className={
                        b.seksi === "REKONSILIASI"
                          ? "bg-amber-50 font-semibold"
                          : i % 2
                            ? "bg-slate-50/60"
                            : ""
                      }
                    >
                      {kolom.map((k) => (
                        <td
                          key={k.key}
                          className={`whitespace-nowrap px-2.5 py-1.5 ${k.key !== "nomor" && k.key !== "keterangan" ? "text-right tabular-nums" : ""}`}
                        >
                          {k.key === "keterangan"
                            ? String(b[k.key] ?? "")
                            : fmt(b[k.key] as number | undefined, k)}
                        </td>
                      ))}
                    </tr>
                  ))
                : (baris as unknown as Record<string, unknown>[]).map((b, i) => (
                    <tr
                      key={i}
                      className={
                        b.jenisBaris === "total"
                          ? "bg-slate-900 font-bold text-white"
                          : b.jenisBaris === "subtotal"
                            ? "bg-[#FFD400]/25 font-semibold"
                            : i % 2
                              ? "bg-slate-50/60"
                              : ""
                      }
                    >
                      {kolom.map((k) => (
                        <td
                          key={k.key}
                          className={`whitespace-nowrap px-2.5 py-1.5 ${k.key !== "label" ? "text-right tabular-nums" : ""}`}
                        >
                          {k.key === "label"
                            ? `${b[k.key]}${b.kategori && b.jenisBaris === "detail" ? "" : ""}`
                            : fmt(b[k.key] as number | undefined, k)}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-[11px] text-muted-foreground">
        Baris kuning = jumlah per kelompok golongan ({Object.keys(KATEGORI_NAMA).join(", ")}),
        baris gelap = grand total. Tombol <span className="font-medium">Kolom</span> mengatur kolom
        yang tampil — default hanya Pelanggan, VA, kWh, dan Jumlah (Rp).
      </p>
    </div>
  );
}
