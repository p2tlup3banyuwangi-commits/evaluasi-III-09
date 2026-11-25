"use client";

import { useCallback, useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Zap,
  LogIn,
  LogOut,
  Upload,
  Loader2,
  FileSpreadsheet,
  ShieldCheck,
  Database,
  LayoutDashboard,
  ClipboardCheck,
} from "lucide-react";
import { LoginDialog } from "@/components/portal/login-dialog";
import { UploadDialog } from "@/components/portal/upload-dialog";
import { DetailDialog } from "@/components/portal/report-detail-dialog";
import { Dashboard } from "@/components/portal/dashboard";
import { EvaluasiPanel, type TargetItem } from "@/components/portal/evaluasi-panel";
import { TargetDialog } from "@/components/portal/target-dialog";
import type { Laporan } from "@/lib/types";

export default function Home() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [memuatAwal, setMemuatAwal] = useState(true);
  const [laporanList, setLaporanList] = useState<Laporan[]>([]);
  const [loginOpen, setLoginOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detail, setDetail] = useState<Laporan | null>(null);
  const [membuatDemo, setMembuatDemo] = useState(false);
  const [targets, setTargets] = useState<TargetItem[]>([]);
  const [targetOpen, setTargetOpen] = useState(false);

  const muatData = useCallback(async () => {
    try {
      const res = await fetch("/api/laporan");
      const data = await res.json();
      setLaporanList(Array.isArray(data.laporan) ? data.laporan : []);
    } catch {
      // diamkan saat jaringan bermasalah, data lama tetap tampil
    }
  }, []);

  const muatTarget = useCallback(async () => {
    try {
      const res = await fetch("/api/target");
      const data = await res.json();
      setTargets(Array.isArray(data.targets) ? data.targets : []);
    } catch {
      // diamkan
    }
  }, []);

  const cekAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setIsAdmin(!!data.isAdmin);
    } catch {
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([cekAuth(), muatData(), muatTarget()]);
      setMemuatAwal(false);
    })();
  }, [cekAuth, muatData, muatTarget]);

  async function handleHapus(l: Laporan) {
    const res = await fetch(`/api/laporan/${l.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Laporan dihapus", { description: l.judul });
      muatData();
    } else {
      const data = await res.json();
      toast.error(data.error || "Gagal menghapus laporan.");
    }
  }

  async function handleDemo() {
    setMembuatDemo(true);
    try {
      const res = await fetch("/api/laporan/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membuat data demo.");
        return;
      }
      toast.success("Data demo dibuat", {
        description: `${data.created.length} periode contoh ditambahkan.`,
      });
      muatData();
    } finally {
      setMembuatDemo(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fafafa]">
      <Toaster position="top-center" richColors />

      {/* Header */}
      <header className="bg-[#0f172a] text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFD400]">
              <Zap className="h-6 w-6 text-[#0f172a]" fill="#0f172a" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight sm:text-xl">
                Portal Laporan TUL III-09
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                Laporan Pendapatan Rekening Listrik - Visualisasi Online
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin ? (
              <>
                <span className="hidden items-center gap-1 rounded-full bg-[#FFD400]/15 px-3 py-1 text-xs font-medium text-[#FFD400] sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5" /> Mode Admin
                </span>
                <Button
                  onClick={() => setUploadOpen(true)}
                  className="bg-[#FFD400] font-semibold text-[#0f172a] hover:bg-[#f1c800]"
                >
                  <Upload className="mr-2 h-4 w-4" /> Upload Excel
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    await fetch("/api/auth/logout", { method: "POST" });
                    setIsAdmin(false);
                    toast.info("Anda telah keluar dari mode admin.");
                  }}
                  className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="sr-only">Keluar</span>
                  <span className="hidden sm:inline">Keluar</span>
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                onClick={() => setLoginOpen(true)}
                className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-[#FFD400]"
              >
                <LogIn className="mr-2 h-4 w-4" /> Login Admin
              </Button>
            )}
          </div>
        </div>
        <div className="h-1 w-full bg-[#FFD400]" />
      </header>

      {/* Konten */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {memuatAwal ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          </div>
        ) : laporanList.length === 0 ? (
          /* Keadaan kosong */
          <div className="mx-auto max-w-2xl rounded-2xl border bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
              <FileSpreadsheet className="h-8 w-8 text-amber-600" />
            </div>
            <h2 className="mt-4 text-xl font-bold">Belum Ada Laporan</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Unggah file Excel laporan TUL III-09 (laporan hasil pendapatan rekening
              listrik bulanan) untuk melihat grafik dan rekapnya di portal ini.
            </p>
            <ol className="mx-auto mt-6 max-w-md space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  1
                </span>
                Masuk sebagai admin (tombol <span className="font-medium">Login Admin</span> di
                kanan atas, password awal <span className="font-mono">admin123</span>).
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  2
                </span>
                Klik <span className="font-medium">Upload Excel</span> lalu pilih file laporan
                III-09 (.xlsx / .xls / .csv).
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  3
                </span>
                Periksa hasil pembacaan, pilih periode, dan simpan. Dashboard langsung
                terisi otomatis.
              </li>
            </ol>
            {isAdmin ? (
              <Button
                onClick={handleDemo}
                disabled={membuatDemo}
                variant="outline"
                className="mt-6"
              >
                {membuatDemo ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Database className="mr-2 h-4 w-4" />
                )}
                Isi Data Contoh (Demo)
              </Button>
            ) : (
              <p className="mt-6 text-xs text-muted-foreground">
                Pengunjung umum dapat melihat dashboard setelah admin mengupload laporan.
              </p>
            )}
          </div>
        ) : (
          <Tabs defaultValue="dashboard" className="space-y-6">
            <TabsList className="grid w-full max-w-md grid-cols-2 bg-white p-1">
              <TabsTrigger
                value="dashboard"
                className="gap-2 data-[state=active]:bg-[#0f172a] data-[state=active]:text-[#FFD400]"
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </TabsTrigger>
              <TabsTrigger
                value="evaluasi"
                className="gap-2 data-[state=active]:bg-[#0f172a] data-[state=active]:text-[#FFD400]"
              >
                <ClipboardCheck className="h-4 w-4" /> Evaluasi
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard">
              <Dashboard
                laporanList={laporanList}
                isAdmin={isAdmin}
                onDelete={handleHapus}
                onOpenDetail={setDetail}
              />
            </TabsContent>

            <TabsContent value="evaluasi">
              <EvaluasiPanel
                laporanList={laporanList}
                targets={targets}
                isAdmin={isAdmin}
                onOpenTarget={() => setTargetOpen(true)}
              />
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto bg-[#0f172a] text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-4 text-xs sm:flex-row">
          <p className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#FFD400]" fill="#FFD400" />
            Portal Laporan TUL III-09
          </p>
          <p>Visualisasi laporan pendapatan rekening listrik - hanya untuk keperluan internal</p>
        </div>
      </footer>

      <LoginDialog
        open={loginOpen}
        onOpenChange={setLoginOpen}
        onSuccess={() => {
          setIsAdmin(true);
          toast.success("Login berhasil. Anda sekarang mode admin.");
        }}
      />
      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} onSaved={muatData} />
      <DetailDialog laporan={detail} onOpenChange={(o) => !o && setDetail(null)} />
      <TargetDialog
        open={targetOpen}
        onOpenChange={setTargetOpen}
        onSaved={muatTarget}
        tahunAwal={laporanList[0]?.tahun}
      />
    </div>
  );
}
