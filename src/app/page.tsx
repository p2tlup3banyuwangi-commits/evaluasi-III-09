"use client";

import { useCallback, useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  LogIn,
  LogOut,
  Upload,
  Loader2,
  FileSpreadsheet,
  ShieldCheck,
  Target as TargetIcon,
} from "lucide-react";
import { LoginDialog } from "@/components/portal/login-dialog";
import { UploadDialog } from "@/components/portal/upload-dialog";
import { Dashboard } from "@/components/portal/dashboard";
import { TargetDialog } from "@/components/portal/target-dialog";
import { LaporanRingkas } from "@/lib/types";
import { Zap } from "lucide-react";

export default function Home() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [memuatAwal, setMemuatAwal] = useState(true);
  const [laporanList, setLaporanList] = useState<LaporanRingkas[]>([]);
  const [targets, setTargets] = useState<{ bulan: number; tahun: number; nilai: number }[]>([]);
  const [loginOpen, setLoginOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);

  const muatData = useCallback(async () => {
    try {
      const res = await fetch("/api/laporan");
      const data = await res.json();
      setLaporanList(Array.isArray(data.laporans) ? data.laporans : []);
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

  return (
    <div className="flex min-h-screen flex-col bg-slate-100/70">
      <Toaster position="top-center" richColors />

      {/* Header */}
      <header className="no-print bg-gradient-to-r from-[#0b1b34] via-[#0f172a] to-[#133072] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFD400] shadow-inner">
              <Zap className="h-7 w-7 text-[#0f172a]" fill="#0f172a" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight sm:text-xl">
                Dashboard Evaluasi TUL III-09
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                Laporan Penjualan Tenaga Listrik Versi Pusat · AP2T — LPB, Pascabayar &amp; Total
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
                  variant="outline"
                  onClick={() => setTargetOpen(true)}
                  className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  <TargetIcon className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Target</span>
                </Button>
                <Button
                  onClick={() => setUploadOpen(true)}
                  className="bg-[#FFD400] font-semibold text-[#0f172a] hover:bg-[#f1c800]"
                >
                  <Upload className="mr-2 h-4 w-4" /> Unggah Excel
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
                  <span className="hidden sm:inline">Keluar</span>
                  <span className="sr-only">Keluar</span>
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
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-4">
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
              Unggah file Excel laporan bulanan (Laporan 1 &amp; 2: LPB, PASCA-NORMAL, TOTAL,
              plus opsional EIS TUL III-07). Dashboard evaluasi langsung terisi otomatis.
            </p>
            <ol className="mx-auto mt-6 max-w-md space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  1
                </span>
                Masuk sebagai admin (tombol <span className="font-medium">Login Admin</span>,
                password awal <span className="font-mono">admin123</span>).
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  2
                </span>
                Klik <span className="font-medium">Unggah Excel</span> lalu pilih semua file laporan
                bulan berjalan sekaligus (.xls / .xlsx).
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  3
                </span>
                Periksa hasil pembacaan &amp; validasi TOTAL = LPB + Pasca, lalu simpan.
              </li>
            </ol>
            {!isAdmin && (
              <p className="mt-6 text-xs text-muted-foreground">
                Pengunjung umum dapat melihat dashboard setelah admin mengunggah laporan.
              </p>
            )}
          </div>
        ) : (
          <Dashboard
            laporanList={laporanList}
            targets={targets}
            isAdmin={isAdmin}
            onRefresh={() => {
              muatData();
              muatTarget();
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto bg-[#0f172a] text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 px-4 py-4 text-xs sm:flex-row">
          <p className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#FFD400]" fill="#FFD400" />
            Dashboard Evaluasi TUL III-09 — Laporan Penjualan Tenaga Listrik
          </p>
          <p>Validasi otomatis TOTAL = LPB + Pasca · Rekonsiliasi EIS TUL III-07</p>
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
      <TargetDialog
        open={targetOpen}
        onOpenChange={setTargetOpen}
        onSaved={muatTarget}
        tahunAwal={laporanList[0]?.tahun}
      />
    </div>
  );
}
