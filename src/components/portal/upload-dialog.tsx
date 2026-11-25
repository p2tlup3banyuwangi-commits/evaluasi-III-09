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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { toast } from "sonner";
import {
  FileSpreadsheet,
  Upload,
  Loader2,
  TriangleAlert,
  Info,
  CheckCircle2,
} from "lucide-react";
import { NAMA_BULAN, formatRupiah, formatAngka } from "@/lib/format";
import type { ParseResult } from "@/lib/types";

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

type Step = "pilih" | "review" | "menyimpan";

export function UploadDialog({ open, onOpenChange, onSaved }: UploadDialogProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("pilih");
  const [parsing, setParsing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<(ParseResult & { namaFile: string }) | null>(null);
  const [judul, setJudul] = useState("");
  const [bulan, setBulan] = useState("1");
  const [tahun, setTahun] = useState(String(new Date().getFullYear()));
  const [ganti, setGanti] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setStep("pilih");
    setFile(null);
    setParsed(null);
    setJudul("");
    setBulan("1");
    setTahun(String(new Date().getFullYear()));
    setGanti(false);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleFileChosen(f: File) {
    setFile(f);
    setParsing(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch("/api/laporan/preview", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membaca file.");
        setFile(null);
        return;
      }
      setParsed(data);
      setBulan(String(data.suggestedMonth));
      setTahun(String(data.suggestedYear));
      setJudul(
        `Laporan TUL III-09 - ${NAMA_BULAN[data.suggestedMonth - 1]} ${data.suggestedYear}`
      );
      setStep("review");
    } catch {
      setError("Terjadi kesalahan jaringan saat mengupload file.");
      setFile(null);
    } finally {
      setParsing(false);
    }
  }

  async function handleSave() {
    if (!parsed) return;
    setStep("menyimpan");
    setError(null);
    try {
      const res = await fetch("/api/laporan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul,
          bulan: Number(bulan),
          tahun: Number(tahun),
          namaFile: parsed.namaFile,
          rows: parsed.rows,
          replace: ganti,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan laporan.");
        if (data.code === "EXISTS") setGanti(true);
        setStep("review");
        return;
      }
      toast.success("Laporan berhasil disimpan", {
        description: `${judul} - ${parsed.rows.length} baris data tersimpan.`,
      });
      onSaved();
      onOpenChange(false);
      reset();
    } catch {
      setError("Terjadi kesalahan jaringan saat menyimpan.");
      setStep("review");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-amber-500" />
            Upload Laporan Excel III-09
          </DialogTitle>
          <DialogDescription>
            Pilih file Excel laporan TUL III-09 (.xlsx, .xls, atau .csv). Sistem akan
            mendeteksi kolom golongan, pelanggan, lembar rekening, dan nilai rekening
            secara otomatis.
          </DialogDescription>
        </DialogHeader>

        {step === "pilih" && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileChosen(f);
            }}
            className="rounded-xl border-2 border-dashed border-amber-400/60 bg-amber-50/40 p-8 text-center"
          >
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.xlsm,.csv"
              className="sr-only"
              id="file-excel"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChosen(f);
              }}
            />
            <FileSpreadsheet className="mx-auto h-12 w-12 text-amber-500" />
            <p className="mt-3 text-sm text-muted-foreground">
              Tarik file Excel ke sini, atau
            </p>
            <Button
              type="button"
              disabled={parsing}
              className="mt-2 bg-[#0f172a] text-[#FFD400] hover:bg-[#1e293b]"
              onClick={() => fileRef.current?.click()}
            >
              {parsing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Membaca file...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" /> Pilih File Excel
                </>
              )}
            </Button>
            {file && !parsing && (
              <p className="mt-3 text-xs text-muted-foreground">{file.name}</p>
            )}
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <TriangleAlert className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === "review" && parsed && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              File <span className="font-semibold">{parsed.namaFile}</span> terbaca:{" "}
              <span className="font-semibold">{parsed.rows.length} baris</span> pada sheet
              &quot;{parsed.sheetName}&quot;, total{" "}
              <span className="font-semibold">{formatRupiah(parsed.totalNilai)}</span>
            </div>

            {parsed.warnings.length > 0 && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {parsed.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="judul">Judul Laporan</Label>
                <Input
                  id="judul"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Laporan TUL III-09 - November 2026"
                />
              </div>
              <div className="space-y-2">
                <Label>Periode Bulan</Label>
                <Select value={bulan} onValueChange={setBulan}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih bulan" />
                  </SelectTrigger>
                  <SelectContent>
                    {NAMA_BULAN.map((m, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tahun">Tahun</Label>
                <Input
                  id="tahun"
                  type="number"
                  value={tahun}
                  onChange={(e) => setTahun(e.target.value)}
                  min={2000}
                  max={2100}
                />
              </div>
            </div>

            <div className="rounded-lg border max-h-96 overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-muted">
                  <TableRow>
                    <TableHead className="w-10">No</TableHead>
                    <TableHead>Golongan Tarif</TableHead>
                    <TableHead className="text-right">Pelanggan</TableHead>
                    <TableHead className="text-right">Lembar Rek.</TableHead>
                    <TableHead className="text-right">Nilai Rekening</TableHead>
                    <TableHead className="text-right">UTS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsed.rows.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{r.golongan}</TableCell>
                      <TableCell className="text-right">
                        {r.jumlahPelanggan !== null ? formatAngka(r.jumlahPelanggan) : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        {r.lembarRekening !== null ? formatAngka(r.lembarRekening) : "-"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatRupiah(r.nilaiRekening)}
                      </TableCell>
                      <TableCell className="text-right">
                        {r.uangSusulan ? formatRupiah(r.uangSusulan) : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="ganti"
                checked={ganti}
                onCheckedChange={(v) => setGanti(v === true)}
              />
              <label htmlFor="ganti" className="text-sm text-muted-foreground">
                Ganti data lama jika laporan periode ini sudah ada
              </label>
            </div>

            <div className="flex justify-between gap-2">
              <Button variant="outline" onClick={reset} disabled={step === "menyimpan"}>
                Pilih File Lain
              </Button>
              <Button
                onClick={handleSave}
                disabled={step === "menyimpan" || parsed.rows.length === 0}
                className="bg-[#0f172a] text-[#FFD400] hover:bg-[#1e293b]"
              >
                {step === "menyimpan" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Simpan Laporan
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
