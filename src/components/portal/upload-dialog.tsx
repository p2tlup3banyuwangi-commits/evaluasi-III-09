"use client";

import { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { EisLepas, ParsedGroup } from "@/lib/types";
import { hitungValidasi } from "@/lib/evaluasi";
import { NAMA_BULAN, formatRupiahRingkas, formatAngka } from "@/lib/format";
import { Paperclip } from "lucide-react";

/** EIS yang tidak berpasangan di batch ini + status laporan periode sama di DB */
interface EisLepasInfo extends EisLepas {
  adaLaporan: boolean;
  unitLaporan: string | null;
}

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const LABEL_BAGIAN: Record<string, string> = {
  "LAP1-LPB": "Lap.1 LPB",
  "LAP1-PASCA": "Lap.1 Pasca",
  "LAP1-TOTAL": "Lap.1 Total",
  "LAP2-LPB": "Lap.2 LPB",
  "LAP2-PASCA": "Lap.2 Pasca",
  "LAP2-TOTAL": "Lap.2 Total",
};

export function UploadDialog({ open, onOpenChange, onSaved }: UploadDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [memilih, setMemilih] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [groups, setGroups] = useState<ParsedGroup[] | null>(null);
  const [eisLepas, setEisLepas] = useState<EisLepasInfo[] | null>(null);
  const [menyimpanEis, setMenyimpanEis] = useState<string | null>(null);
  const [jumlahFile, setJumlahFile] = useState(0);
  const [replace, setReplace] = useState(false);
  const [adaKonflik, setAdaKonflik] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  function reset() {
    setGroups(null);
    setEisLepas(null);
    setMenyimpanEis(null);
    setJumlahFile(0);
    setReplace(false);
    setAdaKonflik(false);
    setMemilih(false);
  }

  async function prosesFiles(files: FileList | File[]) {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    setMemilih(true);
    try {
      const fd = new FormData();
      for (const f of arr) fd.append("files", f);
      const res = await fetch("/api/laporan/preview", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membaca file.");
        setMemilih(false);
        return;
      }
      const gs: ParsedGroup[] = data.groups;
      const es: EisLepasInfo[] = data.eisLepas ?? [];
      setEisLepas(es);
      if (gs.length === 0 && es.length === 0) {
        toast.error("Tidak ada laporan AP2T maupun file EIS yang terbaca dari file yang dipilih.");
        setMemilih(false);
        return;
      }
      setGroups(gs);
      setJumlahFile(data.jumlahFile ?? arr.length);
      setReplace(false);
      setAdaKonflik(false);
    } catch {
      toast.error("Terjadi kesalahan jaringan saat mengunggah.");
      setMemilih(false);
    }
  }

  /** Lampirkan file EIS (yang diunggah terpisah) ke laporan AP2T periode
   *  sama yang sudah tersimpan di database. */
  async function lampirkanEis(item: EisLepasInfo) {
    if (item.bulan === null || item.tahun === null) return;
    setMenyimpanEis(item.namaFile);
    try {
      const res = await fetch("/api/laporan/eis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulan: item.bulan, tahun: item.tahun, eis: item.eis }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal melampirkan file EIS.");
        return;
      }
      toast.success(
        `EIS ${item.namaFile} tersimpan untuk laporan ${NAMA_BULAN[item.bulan - 1]} ${item.tahun}${data.ganti ? " (mengganti EIS lama)" : ""}`
      );
      // Hapus dari daftar lepas; bila tidak ada group lain, tutup dialog.
      const sisa = (eisLepas ?? []).filter((e) => e.namaFile !== item.namaFile);
      setEisLepas(sisa);
      if ((groups ?? []).length === 0 && sisa.length === 0) {
        reset();
        onOpenChange(false);
        onSaved();
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan saat melampirkan EIS.");
    } finally {
      setMenyimpanEis(null);
    }
  }

  async function simpan() {
    if (!groups) return;
    setMenyimpan(true);
    try {
      const res = await fetch("/api/laporan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groups, replace }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setAdaKonflik(true);
        toast.info("Periode sudah ada di database. Centang \"Timpa data lama\" untuk mengganti.");
        return;
      }
      if (!res.ok) {
        toast.error(data.error || "Gagal menyimpan laporan.");
        return;
      }
      toast.success("Laporan tersimpan", {
        description: `${tersimpanText(data.tersimpan)}`,
      });
      reset();
      onOpenChange(false);
      onSaved();
    } catch {
      toast.error("Terjadi kesalahan jaringan saat menyimpan.");
    } finally {
      setMenyimpan(false);
    }
  }

  function tersimpanText(rows: { bulan: number; tahun: number }[] | undefined): string {
    if (!rows || rows.length === 0) return "";
    return rows
      .map((r) => `${NAMA_BULAN[r.bulan - 1]} ${r.tahun}`)
      .join(", ") + " berhasil disimpan.";
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-amber-500" /> Unggah Laporan Excel TUL III-09
          </DialogTitle>
          <DialogDescription>
            Pilih sekali gus file laporan bulan berjalan: Laporan 1 &amp; 2 (LPB, PASCA-NORMAL,
            TOTAL) dan opsional file EIS TUL III-07 untuk rekonsiliasi. Sistem mengenali jenis
            setiap file otomatis.
          </DialogDescription>
        </DialogHeader>

        {!groups && (!eisLepas || eisLepas.length === 0) ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); prosesFiles(e.dataTransfer.files); }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
              dragOver ? "border-amber-400 bg-amber-50" : "border-slate-300 bg-slate-50 hover:bg-slate-100"
            }`}
          >
            {memilih ? (
              <Loader2 className="h-10 w-10 animate-spin text-amber-500" />
            ) : (
              <UploadCloud className="h-10 w-10 text-slate-400" />
            )}
            <p className="text-sm font-medium">
              {memilih ? "Membaca file..." : "Klik atau seret file Excel ke sini"}
            </p>
            <p className="text-xs text-muted-foreground">
              .xls / .xlsx — maksimal 10 MB per file, bisa lebih dari satu file
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".xls,.xlsx"
              className="hidden"
              onChange={(e) => e.target.files && prosesFiles(e.target.files)}
            />
          </div>
        ) : (
          <ScrollArea className="max-h-[55vh] pr-3">
            <div className="space-y-4">
              {(groups ?? []).length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {jumlahFile} file terbaca, dikelompokkan menjadi {groups!.length} periode.
                </p>
              )}
              {(groups ?? []).length === 0 && (eisLepas ?? []).length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {eisLepas!.length} file EIS terbaca. File EIS adalah lampiran rekonsiliasi
                  laporan AP2T — pilih salah satu tindakan di bawah.
                </p>
              )}
              {(groups ?? []).map((g, gi) => {
                const v = hitungValidasi(g.bagian);
                const grand = g.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL")
                  ?.baris.find((b) => b.jenisBaris === "total");
                return (
                  <div key={gi} className="rounded-xl border bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        {NAMA_BULAN[g.bulan - 1]} {g.tahun} — {g.unit}
                      </p>
                      {v.adaTotalUpload && v.ok && (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> TOTAL = LPB+Pasca
                        </Badge>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {g.bagian.map((b) => (
                        <Badge key={`${b.tipe}-${b.jenis}`} variant="outline" className="text-xs">
                          {LABEL_BAGIAN[`${b.tipe}-${b.jenis}`] ?? `${b.tipe}-${b.jenis}`}
                          {b.sumber === "hitung" ? " (otomatis)" : ""}
                        </Badge>
                      ))}
                      {g.eis && <Badge variant="outline" className="text-xs">EIS III-07</Badge>}
                    </div>
                    {grand && (
                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-xs">
                        <div>
                          <p className="text-muted-foreground">Pelanggan</p>
                          <p className="font-semibold">{formatAngka(grand.pelanggan ?? 0)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Pemakaian</p>
                          <p className="font-semibold">
                            {((grand.kwh ?? 0) / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} GWh
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Pendapatan</p>
                          <p className="font-semibold">{formatRupiahRingkas(grand.jumlah ?? 0)}</p>
                        </div>
                      </div>
                    )}
                    {g.warnings.length > 0 && (
                      <div className="mt-3 space-y-1">
                        {g.warnings.map((w, wi) => (
                          <p key={wi} className="flex items-start gap-1.5 text-xs text-amber-700">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {w}
                          </p>
                        ))}
                      </div>
                    )}
                    {g.eis && g.eis.selisihTot !== undefined && (
                      <p className="mt-2 text-xs text-slate-500">
                        Rekonsiliasi EIS ↔ III-09: selisih{" "}
                        <span className={Math.abs(g.eis.selisihTot) <= 2 ? "font-semibold text-emerald-600" : "font-semibold text-red-600"}>
                          {formatAngka(g.eis.selisihTot)} Rp
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
              {/* File EIS yang tidak berpasangan dengan AP2T di unggahan ini */}
              {(eisLepas ?? []).length > 0 && (
                <div className="space-y-3">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                    <Paperclip className="h-4 w-4 text-sky-600" /> File EIS tanpa pasangan AP2T di unggahan ini
                  </p>
                  {(eisLepas ?? []).map((e, ei) => (
                    <div key={ei} className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
                      <p className="text-sm font-semibold text-slate-800">{e.namaFile}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {e.eis.baris.length} baris EIS TUL III-07 terbaca
                        {e.bulan !== null
                          ? ` · periode: ${e.tahun ? `${NAMA_BULAN[e.bulan - 1]} ${e.tahun}` : NAMA_BULAN[e.bulan - 1]} (dari nama file)`
                          : " · periode tidak terdeteksi dari nama file"}
                      </p>
                      {e.adaLaporan && e.bulan !== null && (
                        <Button
                          size="sm"
                          onClick={() => lampirkanEis(e)}
                          disabled={menyimpanEis !== null}
                          className="mt-3 bg-sky-600 font-semibold text-white hover:bg-sky-700"
                        >
                          {menyimpanEis === e.namaFile ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Paperclip className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Lampirkan ke laporan {NAMA_BULAN[e.bulan - 1]} {e.tahun}
                          {e.unitLaporan ? ` — ${e.unitLaporan}` : ""}
                        </Button>
                      )}
                      {!e.adaLaporan && e.bulan !== null && (
                        <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          Laporan AP2T {NAMA_BULAN[e.bulan - 1]} {e.tahun ?? ""} belum ada di database.
                          Unggah EIS ini bersama file Laporan 1 &amp; 2 AP2T (LPB / PASCA / TOTAL)
                          bulan yang sama dalam satu unggahan — atau lampirkan setelah laporan
                          AP2T periode tersebut tersimpan.
                        </p>
                      )}
                      {e.bulan === null && (
                        <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          Periode tidak terbaca dari nama file. Beri nama file memuat bulan
                          (mis. "EIS NOVEMBER 2026.xls"), atau unggah bersama file laporan
                          AP2T bulan yang sama.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {adaKonflik && (
                <label className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
                  <Checkbox checked={replace} onCheckedChange={(v) => setReplace(v === true)} />
                  Timpa laporan periode yang sudah ada di database
                </label>
              )}
            </div>
          </ScrollArea>
        )}

        <Separator />
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            onClick={() => ((groups ?? []).length > 0 || (eisLepas ?? []).length > 0 ? reset() : onOpenChange(false))}
          >
            {(groups ?? []).length > 0 || (eisLepas ?? []).length > 0 ? "Pilih file lain" : "Batal"}
          </Button>
          {(groups ?? []).length > 0 && (
            <Button
              onClick={simpan}
              disabled={menyimpan}
              className="bg-[#FFD400] font-semibold text-[#0f172a] hover:bg-[#f1c800]"
            >
              {menyimpan ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Simpan {groups!.length > 1 ? `${groups!.length} periode` : "Laporan"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
