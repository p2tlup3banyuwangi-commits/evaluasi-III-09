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
import { ExternalLink, FileSpreadsheet, Link2, Loader2, Plus, Trash2 } from "lucide-react";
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

export function SpreadsheetDialog({ open, onOpenChange, role, namaUser }: SpreadsheetDialogProps) {
  const [links, setLinks] = useState<Tautan[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [hapusTarget, setHapusTarget] = useState<Tautan | null>(null);
  const [form, setForm] = useState({
    judul: "",
    url: "",
    tahun: String(new Date().getFullYear()),
    kategori: "SUSUT",
    keterangan: "",
  });

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const res = await fetch("/api/spreadsheet");
      const data = await res.json();
      if (res.ok) setLinks(data.links ?? []);
      else toast.error(data.error || "Gagal memuat tautan spreadsheet.");
    } catch {
      toast.error("Gagal memuat tautan spreadsheet.");
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    if (open) muat();
  }, [open, muat]);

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
              tahun-tahun berikutnya. Sheet harus dibagikan minimal <b>Anyone with the link: Viewer</b> agar
              bisa diverifikasi dan dibuka langsung dari portal.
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
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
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
