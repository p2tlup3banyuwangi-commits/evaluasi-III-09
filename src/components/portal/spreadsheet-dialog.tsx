"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExternalLink, FileSpreadsheet, Link2, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Tautan {
  id: string;
  judul: string;
  url: string;
  docId: string | null;
  tahun: number | null;
  kategori: string | null;
  keterangan: string | null;
  oleh: string | null;
  createdAt: string;
}

interface Bacaan {
  dibacaPada: string;
  jumlahSheet: number;
  sheets: { nama: string; baris: number; kolom: number }[];
  metrik: { sheet: string; label: string; nilai: number[] }[];
  pratinjau: { sheet: string; baris: string[][] };
}

interface SpreadsheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: "ADMIN" | "UP3" | "ULP";
  namaUser: string;
}

const LABEL_KATEGORI: Record<string, string> = {
  SUSUT: "Susut",
  KINERJA: "Kinerja KPI",
  LAPORAN: "Laporan",
  LAINNYA: "Lainnya",
};

const fmtAngka = (n: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SpreadsheetDialog({ open, onOpenChange, role, namaUser }: SpreadsheetDialogProps) {
  const [links, setLinks] = useState<Tautan[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [hapusTarget, setHapusTarget] = useState<Tautan | null>(null);
  const [bacaan, setBacaan] = useState<Record<string, Bacaan>>({});
  const [gagalBaca, setGagalBaca] = useState<Record<string, string>>({});
  const [membaca, setMembaca] = useState<string | null>(null);
  const [form, setForm] = useState({
    judul: "",
    url: "",
    tahun: String(new Date().getFullYear()),
    kategori: "SUSUT",
    keterangan: "",
  });

  const muat = useCallback(async (): Promise<Tautan[]> => {
    setMemuat(true);
    try {
      const res = await fetch("/api/spreadsheet");
      const data = await res.json();
      if (res.ok) {
        setLinks(data.links ?? []);
        return data.links ?? [];
      }
      toast.error(data.error || "Gagal memuat tautan spreadsheet.");
      return [];
    } catch {
      toast.error("Gagal memuat tautan spreadsheet.");
      return [];
    } finally {
      setMemuat(false);
    }
  }, []);

  /** Baca isi spreadsheet langsung dari Google (real-time) */
  const baca = useCallback(async (l: Tautan) => {
    setMembaca(l.id);
    try {
      const res = await fetch(`/api/spreadsheet/baca?id=${l.id}`);
      const data = await res.json();
      if (res.ok) {
        setBacaan((p) => ({ ...p, [l.id]: data as Bacaan }));
        setGagalBaca((p) => {
          const q = { ...p };
          delete q[l.id];
          return q;
        });
      } else {
        setGagalBaca((p) => ({ ...p, [l.id]: data.error || "Gagal membaca spreadsheet." }));
      }
    } catch {
      setGagalBaca((p) => ({ ...p, [l.id]: "Gagal membaca spreadsheet (jaringan)." }));
    } finally {
      setMembaca(null);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let batal = false;
    muat().then(async (daftar) => {
      // Baca otomatis isi sheet (maks 5 tautan terbaru) secara berurutan
      // supaya analisa yang tampil selalu versi terbaru dari Google
      for (const l of daftar.slice(0, 5)) {
        if (batal) return;
        await baca(l);
      }
    });
    return () => {
      batal = true;
    };
  }, [open, muat, baca]);

  async function tambah(e: React.FormEvent) {
    e.preventDefault();
    if (!form.judul.trim() || !form.url.trim()) {
      toast.error("Judul dan URL spreadsheet wajib diisi.");
      return;
    }
    setMenyimpan(true);
    try {
      const res = await fetch("/api/spreadsheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menyimpan tautan.");
        return;
      }
      const pesanAkses =
        data.akses === "publik"
          ? "Tautan terverifikasi dapat diakses publik."
          : data.akses === "privat"
            ? "Tautan disimpan, tetapi sekarang tidak bisa dibaca publik (sheet mungkin privat)."
            : "Tautan disimpan (verifikasi akses tidak dapat dilakukan saat ini).";
      toast.success(`Tautan "${data.link.judul}" tersimpan. ${pesanAkses}`);
      setForm({ judul: "", url: "", tahun: String(new Date().getFullYear()), kategori: "SUSUT", keterangan: "" });
      muat();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function hapus() {
    if (!hapusTarget) return;
    try {
      const res = await fetch(`/api/spreadsheet?id=${hapusTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menghapus tautan.");
        return;
      }
      toast.success(`Tautan "${hapusTarget.judul}" dihapus.`);
      muat();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setHapusTarget(null);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-amber-600" /> Konek Spreadsheet — Bahan Evaluasi Tambahan
            </DialogTitle>
            <DialogDescription>
              Tempel tautan Google Sheets yang dipakai unit (susut, kinerja, laporan) agar selalu tersedia di
              portal sebagai bahan evaluasi — datanya banyak di spreadsheet dan tautan ini bisa dipakai lagi di
              tahun-tahun berikutnya. Portal juga <b>membaca isi sheet secara langsung (real-time)</b> setiap
              kali dibuka atau tombol baca ditekan, jadi kalau spreadsheet diubah, analisa di sini ikut
              berubah. Sheet harus dibagikan minimal <b>Anyone with the link: Viewer</b> agar bisa dibaca
              otomatis.
            </DialogDescription>
          </DialogHeader>

          {/* Form tambah */}
          <form onSubmit={tambah} className="grid gap-3 rounded-xl border bg-slate-50 p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="ss-judul">Judul *</Label>
                <Input
                  id="ss-judul"
                  placeholder="mis. Monitoring Susut UP3 Banyuwangi 2026"
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  maxLength={120}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ss-url">Tautan Google Sheets *</Label>
                <Input
                  id="ss-url"
                  type="url"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label>Tahun data</Label>
                <Input
                  inputMode="numeric"
                  placeholder="2026"
                  value={form.tahun}
                  onChange={(e) => setForm({ ...form, tahun: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Kategori</Label>
                <Select value={form.kategori} onValueChange={(v) => setForm({ ...form, kategori: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SUSUT">Susut</SelectItem>
                    <SelectItem value="KINERJA">Kinerja KPI</SelectItem>
                    <SelectItem value="LAPORAN">Laporan</SelectItem>
                    <SelectItem value="LAINNYA">Lainnya</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ss-ket">Keterangan (opsional)</Label>
                <Input
                  id="ss-ket"
                  placeholder="mis. bahan evaluasi susut bulanan"
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                />
              </div>
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={menyimpan}
              className="justify-self-start bg-[#FFD400] font-semibold text-[#0f172a] hover:bg-[#f1c800]"
            >
              {menyimpan ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
              Simpan Tautan
            </Button>
          </form>

          {/* Daftar tautan */}
          <div className="mt-1 grid gap-2">
            {memuat ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat tautan...
              </div>
            ) : links.length === 0 ? (
              <div className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
                <FileSpreadsheet className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                Belum ada tautan spreadsheet. Tempel tautan Google Sheets pertama di atas.
              </div>
            ) : (
              links.map((l) => (
                <div key={l.id} className="flex items-start gap-3 rounded-xl border p-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                    <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium">{l.judul}</p>
                      {l.kategori && (
                        <Badge variant="secondary" className="text-[10px]">
                          {LABEL_KATEGORI[l.kategori] ?? l.kategori}
                        </Badge>
                      )}
                      {l.tahun && (
                        <Badge variant="outline" className="text-[10px]">
                          {l.tahun}
                        </Badge>
                      )}
                    </div>
                    {l.keterangan && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{l.keterangan}</p>
                    )}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Ditambahkan oleh {l.oleh ?? "-"} ·{" "}
                      {new Date(l.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                    {gagalBaca[l.id] && (
                      <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-700">
                        {gagalBaca[l.id]}
                      </p>
                    )}
                    {bacaan[l.id] && (
                      <div className="mt-2 space-y-2 rounded-lg border bg-slate-50 p-2.5">
                        <p className="text-[11px] font-medium text-emerald-700">
                          Dibaca langsung dari Google: {formatWaktu(bacaan[l.id].dibacaPada)} ·{" "}
                          {bacaan[l.id].jumlahSheet} sheet
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {bacaan[l.id].sheets.slice(0, 12).map((s) => (
                            <Badge key={s.nama} variant="outline" className="text-[10px] font-normal">
                              {s.nama} ({s.baris}×{s.kolom})
                            </Badge>
                          ))}
                          {bacaan[l.id].sheets.length > 12 && (
                            <Badge variant="secondary" className="text-[10px]">
                              +{bacaan[l.id].sheets.length - 12} sheet lain
                            </Badge>
                          )}
                        </div>
                        {bacaan[l.id].metrik.length > 0 && (
                          <div className="overflow-x-auto rounded-md border">
                            <table className="w-full min-w-[420px] text-left text-[11px]">
                              <thead className="bg-slate-100 text-slate-600">
                                <tr>
                                  <th className="px-2 py-1.5 font-medium">Metrik terdeteksi</th>
                                  <th className="px-2 py-1.5 font-medium">Angka dari sheet</th>
                                </tr>
                              </thead>
                              <tbody>
                                {bacaan[l.id].metrik.slice(0, 10).map((m, i) => (
                                  <tr key={i} className="border-t">
                                    <td className="px-2 py-1 font-medium">{m.label}</td>
                                    <td className="px-2 py-1 tabular-nums text-slate-600">
                                      <span className="text-[10px] text-slate-400">[{m.sheet}] </span>
                                      {m.nilai.slice(-6).map(fmtAngka).join(" · ")}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        {bacaan[l.id].pratinjau.baris.length > 0 && (
                          <details>
                            <summary className="cursor-pointer text-[11px] font-medium text-slate-600">
                              Pratinjau sheet &quot;{bacaan[l.id].pratinjau.sheet}&quot;
                            </summary>
                            <div className="mt-1 overflow-x-auto rounded-md border">
                              <table className="min-w-[480px] text-left text-[10px]">
                                <tbody>
                                  {bacaan[l.id].pratinjau.baris.map((bar, i) => (
                                    <tr key={i} className={i === 0 ? "bg-slate-100 font-medium" : "border-t"}>
                                      {bar.map((c, j) => (
                                        <td key={j} className="max-w-[140px] truncate px-1.5 py-1">
                                          {c}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => baca(l)}
                      disabled={membaca === l.id}
                      title="Baca isi sheet langsung dari Google (real-time)"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${membaca === l.id ? "animate-spin" : ""}`}
                      />
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a href={l.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                    {(role === "ADMIN" || l.oleh === namaUser) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setHapusTarget(l)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!hapusTarget} onOpenChange={(o) => !o && setHapusTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus tautan spreadsheet?</AlertDialogTitle>
            <AlertDialogDescription>
              Tautan &quot;{hapusTarget?.judul}&quot; akan dihapus dari daftar bahan evaluasi. Spreadsheet asli
              di Google Sheets tidak terpengaruh.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={hapus} className="bg-red-600 hover:bg-red-700">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
