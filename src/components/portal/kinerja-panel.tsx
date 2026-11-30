"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  FileSpreadsheet,
  Gauge,
  Loader2,
  RefreshCw,
  Save,
} from "lucide-react";

interface InfoUser {
  nama: string;
  role: "ADMIN" | "UP3" | "ULP";
  ulp: string | null;
  username: string;
}

interface KpiHasil {
  id: string;
  no: string | null;
  nama: string;
  pol: string | null;
  satuan: string | null;
  bobot: number | null;
  targetTahun: number | null;
  target: number | null;
  real: number | null;
  cap: number | null;
  capMax: number | null;
  nilai: number | null;
}

interface UnitHasil {
  id: string;
  kode: string;
  nama: string;
  tipe: string;
  nko: number | null;
  kpis: KpiHasil[];
}

interface HasilImpor {
  unit: string;
  bulan: number;
  kpi: number;
  realisasi: number;
  baru: number;
}

const BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Ags", "Sep", "Okt", "Nov", "Des",
];

function fmt(v: number | null, digit = 2): string {
  if (v === null || v === undefined) return "-";
  return v.toLocaleString("id-ID", { maximumFractionDigits: digit });
}

export function KinerjaPanel({
  open,
  onOpenChange,
  user,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: InfoUser;
}) {
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [units, setUnits] = useState<UnitHasil[]>([]);
  const [kodeUnit, setKodeUnit] = useState<string>("5167");
  const [memuat, setMemuat] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [mengimpor, setMengimpor] = useState(false);
  const [editReal, setEditReal] = useState<Record<string, string>>({});
  const [editTarget, setEditTarget] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const bolehUnit = useMemo(() => {
    const u = units.find((x) => x.kode === kodeUnit);
    if (!u) return false;
    if (user.role === "ADMIN" || user.role === "UP3") return true;
    return (user.ulp ?? "").trim().toUpperCase() === u.nama.trim().toUpperCase();
  }, [units, kodeUnit, user]);

  const muat = useCallback(async (bln: number) => {
    setMemuat(true);
    try {
      const res = await fetch(`/api/kinerja?bulan=${bln}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal memuat data kinerja.");
        return;
      }
      const list: UnitHasil[] = data.units ?? [];
      setUnits(list);
      setEditReal({});
      setEditTarget({});
    } catch {
      toast.error("Koneksi bermasalah.");
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    if (open) muat(bulan);
  }, [open, bulan, muat]);

  const unit = units.find((x) => x.kode === kodeUnit) ?? null;

  function isiEditDariUnit(u: UnitHasil | null) {
    if (!u) return;
    const r: Record<string, string> = {};
    const t: Record<string, string> = {};
    for (const k of u.kpis) {
      r[k.id] = k.real === null ? "" : String(k.real);
      t[k.id] = k.target === null ? "" : String(k.target);
    }
    setEditReal(r);
    setEditTarget(t);
  }

  useEffect(() => {
    isiEditDariUnit(unit);
  }, [unit]);

  async function simpan(jenis: "realisasi" | "target") {
    if (!unit) return;
    setMenyimpan(true);
    try {
      const sumber = jenis === "realisasi" ? editReal : editTarget;
      const items = unit.kpis
        .filter((k) => sumber[k.id] !== undefined)
        .map((k) => {
          // Terima kedua format: "1.234,56" (id-ID) dan "1234.56" (titik desimal)
          const mentah = (sumber[k.id] ?? "").trim().replace(/\s/g, "");
          const raw =
            mentah.includes(",") && mentah.includes(".")
              ? mentah.replace(/\./g, "").replace(",", ".")
              : mentah.includes(",")
                ? mentah.replace(",", ".")
                : mentah;
          const n = raw === "" ? null : Number(raw);
          return { kpiId: k.id, nilai: n !== null && isFinite(n) ? n : null };
        });
      const res = await fetch("/api/kinerja", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitKode: unit.kode, bulan, jenis, items }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menyimpan.");
        return;
      }
      toast.success(
        `${jenis === "realisasi" ? "Realisasi" : "Target"} ${unit.nama} tersimpan`,
        { description: `${data.tersimpan} KPI diperbarui (s.d. ${BULAN_SINGKAT[bulan - 1]}).` }
      );
      await muat(bulan);
    } finally {
      setMenyimpan(false);
    }
  }

  async function imporExcel(file: File) {
    setMengimpor(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/kinerja/impor", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Impor gagal.");
        return;
      }
      const r = (data.hasil ?? []) as HasilImpor[];
      toast.success("Excel kinerja berhasil diimpor", {
        description: r
          .map((x) => `${x.unit}: ${x.realisasi} realisasi (s.d. ${BULAN_SINGKAT[x.bulan - 1]})`)
          .join(" · "),
      });
      await muat(bulan);
    } finally {
      setMengimpor(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const nkoBadge = (nko: number | null) =>
    nko === null ? "outline" : nko >= 100 ? "default" : nko >= 95 ? "secondary" : "destructive";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-amber-500" />
            Kinerja KPI — Kontrak Manajemen 2026
          </DialogTitle>
          <DialogDescription>
            UP3 Banyuwangi &amp; 5 ULP. Pilih unit dan bulan, perbarui realisasi langsung di sini,
            atau impor file Excel REALISASI KINERJA (5167/51670/...). Realisasi bersifat kumulatif
            s.d. bulan terpilih.
            {user.role === "UP3" && " Sebagai UP3, Anda dapat mengisi (bypass) data semua ULP."}
            {user.role === "ULP" && ` Anda berwenang mengubah data ${user.ulp ?? "unit Anda"} saja.`}
          </DialogDescription>
        </DialogHeader>

        {/* Pemilih unit & bulan + aksi */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Unit</p>
            <Select value={kodeUnit} onValueChange={setKodeUnit}>
              <SelectTrigger aria-label="Pilih unit">
                <SelectValue placeholder="Pilih unit" />
              </SelectTrigger>
              <SelectContent>
                {units.map((u) => (
                  <SelectItem key={u.kode} value={u.kode}>
                    {u.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-32 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Bulan (s.d.)</p>
            <Select value={String(bulan)} onValueChange={(v) => setBulan(Number(v))}>
              <SelectTrigger aria-label="Pilih bulan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BULAN_SINGKAT.map((b, i) => (
                  <SelectItem key={b} value={String(i + 1)}>
                    s.d. {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            {unit && (
              <Badge variant={nkoBadge(unit.nko) as "default" | "secondary" | "destructive" | "outline"} className="px-3 py-1.5 text-sm">
                NKO: {fmt(unit.nko, 4)}
              </Badge>
            )}
            {(user.role === "ADMIN" || user.role === "UP3") && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xls,.xlsx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) imporExcel(f);
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={mengimpor}
                  onClick={() => fileRef.current?.click()}
                >
                  {mengimpor ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="mr-1.5 h-4 w-4" />
                  )}
                  Impor Excel
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => muat(bulan)} disabled={memuat}>
              <RefreshCw className={`mr-1.5 h-4 w-4 ${memuat ? "animate-spin" : ""}`} />
              Muat Ulang
            </Button>
          </div>
        </div>

        {/* Tabel KPI */}
        {memuat && !unit ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
          </div>
        ) : unit ? (
          <div className="max-h-[52vh] overflow-y-auto rounded-lg border">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="sticky top-0 bg-[#0f172a] text-white">
                <tr>
                  <th className="px-2 py-2 text-left font-medium">No</th>
                  <th className="px-2 py-2 text-left font-medium">KPI</th>
                  <th className="px-2 py-2 text-center font-medium">Pol</th>
                  <th className="px-2 py-2 text-left font-medium">Sat</th>
                  <th className="px-2 py-2 text-right font-medium">Bobot</th>
                  <th className="px-2 py-2 text-right font-medium">Tgt 1 Thn</th>
                  <th className="px-2 py-2 text-right font-medium">Target s.d.</th>
                  <th className="px-2 py-2 text-right font-medium">Realisasi s.d.</th>
                  <th className="px-2 py-2 text-right font-medium">Cap. %</th>
                  <th className="px-2 py-2 text-right font-medium">Nilai</th>
                </tr>
              </thead>
              <tbody>
                {unit.kpis.map((k, i) => {
                  const masalah = k.cap !== null && k.cap < 95;
                  return (
                    <tr key={k.id} className={i % 2 ? "bg-slate-50" : "bg-white"}>
                      <td className="px-2 py-1.5 text-xs text-muted-foreground">{k.no || "-"}</td>
                      <td className="max-w-72 px-2 py-1.5" title={k.nama}>
                        {k.nama}
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        {k.pol === "naik" ? (
                          <ArrowUp className="inline h-3.5 w-3.5 text-emerald-600" />
                        ) : k.pol === "turun" ? (
                          <ArrowDown className="inline h-3.5 w-3.5 text-sky-600" />
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-xs">{k.satuan || "-"}</td>
                      <td className="px-2 py-1.5 text-right text-xs">{fmt(k.bobot)}</td>
                      <td className="px-2 py-1.5 text-right">{fmt(k.targetTahun)}</td>
                      <td className="px-2 py-1.5 text-right">
                        {bolehUnit ? (
                          <Input
                            aria-label={`Target ${k.nama}`}
                            className="h-7 w-24 px-2 text-right text-xs"
                            inputMode="decimal"
                            value={editTarget[k.id] ?? ""}
                            onChange={(e) =>
                              setEditTarget({ ...editTarget, [k.id]: e.target.value })
                            }
                          />
                        ) : (
                          fmt(k.target)
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {bolehUnit ? (
                          <Input
                            aria-label={`Realisasi ${k.nama}`}
                            className="h-7 w-24 px-2 text-right text-xs"
                            inputMode="decimal"
                            placeholder="-"
                            value={editReal[k.id] ?? ""}
                            onChange={(e) => setEditReal({ ...editReal, [k.id]: e.target.value })}
                          />
                        ) : (
                          fmt(k.real)
                        )}
                      </td>
                      <td
                        className={`px-2 py-1.5 text-right font-medium ${
                          masalah ? "text-red-600" : k.cap !== null && k.cap >= 100 ? "text-emerald-600" : ""
                        }`}
                      >
                        {fmt(k.cap)}
                      </td>
                      <td className="px-2 py-1.5 text-right">{fmt(k.nilai)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Belum ada data unit.
          </p>
        )}

        {/* Aksi simpan */}
        {unit && bolehUnit && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <p className="text-xs text-muted-foreground">
              Realisasi &amp; target ditulis kumulatif s.d. {BULAN_SINGKAT[bulan - 1]}. Kosongkan
              realisasi lalu simpan untuk menghapusnya. Capaian maks 110 (KPI % ber-target 100
              dibatasi 100).
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={menyimpan}
                onClick={() => simpan("target")}
              >
                <Save className="mr-1.5 h-4 w-4" /> Simpan Target
              </Button>
              <Button
                size="sm"
                disabled={menyimpan}
                onClick={() => simpan("realisasi")}
                className="bg-[#0f172a] text-[#FFD400] hover:bg-[#1e293b]"
              >
                {menyimpan ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-4 w-4" />
                )}
                Simpan Realisasi
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
