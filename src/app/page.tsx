"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  Sparkles,
  Upload,
  FileSpreadsheet,
  Target as TargetIcon,
  Users,
  Zap,
  Gauge,
  Link2,
  GitCompareArrows,
} from "lucide-react";
import { LoginScreen } from "@/components/portal/login-screen";
import { UploadDialog } from "@/components/portal/upload-dialog";
import { Dashboard } from "@/components/portal/dashboard";
import { TargetDialog } from "@/components/portal/target-dialog";
import { UsersDialog } from "@/components/portal/users-dialog";
import { SpreadsheetDialog } from "@/components/portal/spreadsheet-dialog";
import { SpreadsheetDashboard } from "@/components/portal/spreadsheet-dashboard";
import { SimpelDashboard } from "@/components/portal/simpel-dashboard";
import { PeriodeBar } from "@/components/portal/periode-bar";
import { PerbandinganPanel } from "@/components/portal/perbandingan-panel";
import { KinerjaPanel } from "@/components/portal/kinerja-panel";
import { AsistenAi } from "@/components/portal/asisten-ai";
import { UserMenu, LABEL_ROLE } from "@/components/portal/user-menu";
import { LaporanRingkas } from "@/lib/types";

interface InfoUser {
  nama: string;
  role: "ADMIN" | "UP3" | "ULP";
  ulp: string | null;
  username: string;
}

interface StatusDb {
  terhubung: boolean;
  provider: string;
  host?: string;
  supabase: boolean;
}

export default function Home() {
  const [user, setUser] = useState<InfoUser | null>(null);
  const [memuatAwal, setMemuatAwal] = useState(true);
  const [laporanList, setLaporanList] = useState<LaporanRingkas[]>([]);
  const [targets, setTargets] = useState<{ bulan: number; tahun: number; nilai: number }[]>([]);
  const [statusDb, setStatusDb] = useState<StatusDb | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [kinerjaOpen, setKinerjaOpen] = useState(false);
  const [spreadsheetOpen, setSpreadsheetOpen] = useState(false);
  const [bandingOpen, setBandingOpen] = useState(false);

  // Periode GLOBAL: bulan & tahun dipisah. Semua data terhubung mengikutinya.
  // Bila pengguna belum memilih manual, periode otomatis mengikuti laporan terbaru
  // (diturunkan saat render, tanpa efek — lihat periodeEfektif).
  const [bulanPilih, setBulanPilih] = useState<number | null>(null);
  const [tahunPilih, setTahunPilih] = useState<number | null>(null);

  const isAdmin = user?.role === "ADMIN";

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
      setUser(data.login ? (data.user as InfoUser) : null);
    } catch {
      setUser(null);
    }
  }, []);

  const muatStatusDb = useCallback(async () => {
    try {
      const res = await fetch("/api/db-status");
      setStatusDb(await res.json());
    } catch {
      setStatusDb({ terhubung: false, provider: "-", supabase: false });
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([cekAuth(), muatData(), muatTarget(), muatStatusDb()]);
      setMemuatAwal(false);
    })();
  }, [cekAuth, muatData, muatTarget, muatStatusDb]);

  // Periode efektif: pilihan manual pengguna, kalau tidak DEFAULT N-1
  // (bulan sebelum bulan berjalan — mis. Desember 2026 -> November 2026).
  // Bulan & tahun dipilih TERPISAH di PeriodeBar.
  const periodeEfektif = useMemo(() => {
    if (bulanPilih !== null && tahunPilih !== null) {
      return { bulan: bulanPilih, tahun: tahunPilih };
    }
    // Default N-1: data pertama kali muncul = bulan lalu.
    const kini = new Date();
    const b = kini.getMonth() + 1; // 1..12
    return b === 1
      ? { bulan: 12, tahun: kini.getFullYear() - 1 }
      : { bulan: b - 1, tahun: kini.getFullYear() };
  }, [bulanPilih, tahunPilih]);
  const bulan = periodeEfektif.bulan;
  const tahun = periodeEfektif.tahun;

  function gantiPeriode(b: number, t: number) {
    setBulanPilih(b);
    setTahunPilih(t);
  }

  // Daftar tahun yang tersedia untuk pemilih tahun (laporan + tahun berjalan)
  const tahunTersedia = useMemo(() => {
    const s = new Set<number>(laporanList.map((l) => l.tahun));
    s.add(new Date().getFullYear());
    return [...s].sort((a, b) => b - a);
  }, [laporanList]);

  // Layar pemuatan awal
  if (memuatAwal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#0b1b34] via-[#0f172a] to-[#133072]">
        <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl bg-[#FFD400] shadow-2xl shadow-amber-500/30">
          <Zap className="h-9 w-9 text-[#0f172a]" fill="#0f172a" />
        </div>
        <p className="text-sm font-medium tracking-wide text-slate-300">
          Memuat Dashboard Evaluasi TUL III-09...
        </p>
        <Toaster position="top-center" richColors />
      </div>
    );
  }

  // Belum login: tampilkan layar login layar penuh
  if (!user) {
    return (
      <>
        <LoginScreen
          onSuccess={(u) => {
            setUser(u);
            muatData();
            muatTarget();
            muatStatusDb();
            toast.success(`Selamat datang, ${u.nama}!`);
          }}
        />
        <Toaster position="top-center" richColors />
      </>
    );
  }

  const adaLaporan = laporanList.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100/70">
      <Toaster position="top-center" richColors />

      {/* Header */}
      <header className="no-print sticky top-0 z-40 bg-gradient-to-r from-[#0b1b34] via-[#0f172a] to-[#133072] text-white shadow-md">
        <div className="pointer-events-none absolute -top-20 left-1/3 h-44 w-72 rounded-full bg-[#FFD400]/10 blur-3xl" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFD400] shadow-inner">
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 md:inline-flex">
              <span
                className={`h-2 w-2 rounded-full ${statusDb?.terhubung ? "bg-emerald-400" : "bg-red-400"}`}
              />
              <span className="text-xs text-slate-200">
                {statusDb?.terhubung
                  ? statusDb.supabase
                    ? "Supabase PostgreSQL"
                    : "PostgreSQL Terhubung"
                  : "DB Terputus"}
              </span>
            </span>
            {!isAdmin && (
              <span className="hidden items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
                {LABEL_ROLE[user.role]}
                {user.ulp ? ` · ${user.ulp}` : ""}
              </span>
            )}
            {isAdmin && (
              <span className="hidden items-center gap-1 rounded-full bg-[#FFD400]/15 px-3 py-1 text-xs font-medium text-[#FFD400] sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5" /> {LABEL_ROLE.ADMIN}
              </span>
            )}
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUsersOpen(true)}
                className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <Users className="mr-1.5 h-4 w-4" /> Pengguna
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTargetOpen(true)}
                className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
              >
                <TargetIcon className="mr-1.5 h-4 w-4" /> Target
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSpreadsheetOpen(true)}
              className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <Link2 className="mr-1.5 h-4 w-4" /> Konek Sheets
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setKinerjaOpen(true)}
              className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <Gauge className="mr-1.5 h-4 w-4" /> Kinerja KPI
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBandingOpen(true)}
              className="border-slate-600 bg-transparent text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <GitCompareArrows className="mr-1.5 h-4 w-4" /> Perbandingan MoM
            </Button>
            <UserMenu
              user={{ nama: user.nama, username: user.username, role: user.role, ulp: user.ulp }}
              isAdmin={isAdmin}
              onKelolaPengguna={() => setUsersOpen(true)}
              onAturTarget={() => setTargetOpen(true)}
            />
            {adaLaporan && (
              <Button
                size="sm"
                onClick={() => setAiOpen(true)}
                className="bg-gradient-to-r from-[#b78900] to-[#d4a017] font-semibold text-white shadow-md transition hover:opacity-90"
              >
                <Sparkles className="mr-1.5 h-4 w-4" /> Asisten AI
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => setUploadOpen(true)}
              className="bg-[#FFD400] font-semibold text-[#0f172a] hover:bg-[#f1c800]"
            >
              <Upload className="mr-1.5 h-4 w-4" /> Unggah Excel
            </Button>
          </div>
        </div>
        <div className="h-1 w-full bg-[#FFD400]" />
      </header>

      {/* Konten */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-4">
        {/* Pemilih periode GLOBAL — bulan & tahun terpisah, diikuti semua data */}
        <PeriodeBar
          bulan={bulan}
          tahun={tahun}
          tahunTersedia={tahunTersedia}
          onChange={gantiPeriode}
          sumber={["AP2T", "Google Sheets", "SIMPEL-S"]}
        />

        {!adaLaporan ? (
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
                Klik <span className="font-medium">Unggah Excel</span> lalu pilih semua file laporan
                bulan berjalan sekaligus (.xls / .xlsx).
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  2
                </span>
                Periksa hasil pembacaan &amp; validasi TOTAL = LPB + Pasca.
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-xs font-bold text-[#FFD400]">
                  3
                </span>
                Simpan — dashboard evaluasi langsung terbentuk.
              </li>
            </ol>
          </div>
        ) : (
          <Dashboard
            laporanList={laporanList}
            targets={targets}
            isAdmin={isAdmin}
            bulan={bulan}
            tahun={tahun}
            onRefresh={() => {
              muatData();
              muatTarget();
            }}
            onBukaAsistenAi={() => setAiOpen(true)}
          />
        )}

        {/* Data real-time dari Google Sheets yang terhubung — ikut periode terpilih.
            Diletakkan PALING BAWAH (di bawah dashboard AP2T) sesuai susunan yang diminta. */}
        <SpreadsheetDashboard bulan={bulan} tahun={tahun} onBukaKelola={() => setSpreadsheetOpen(true)} />

        {/* Data real-time dari aplikasi SIMPEL-S (monitoring susut PLN) — ikut periode terpilih.
            Singkron selalu LOGIN dulu ke SIMPEL-S lalu memilih periode evaluasi mendetail. */}
        <SimpelDashboard bulan={bulan} tahun={tahun} />
      </main>

      {/* Footer */}
      <footer className="mt-auto bg-[#0f172a] text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 px-4 py-4 text-xs sm:flex-row">
          <p className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#FFD400]" fill="#FFD400" />
            Dashboard Evaluasi TUL III-09 — Laporan Penjualan Tenaga Listrik
          </p>
          <p className="flex items-center gap-2">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${statusDb?.terhubung ? "bg-emerald-400" : "bg-red-400"}`}
            />
            {statusDb?.terhubung
              ? statusDb.supabase
                ? "Database: Supabase (PostgreSQL)"
                : "Database: PostgreSQL · Supabase-ready"
              : "Database: terputus"}{" "}
            · Validasi TOTAL = LPB + Pasca
          </p>
        </div>
      </footer>

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} onSaved={muatData} />
      <KinerjaPanel
        open={kinerjaOpen}
        onOpenChange={setKinerjaOpen}
        user={{ nama: user.nama, username: user.username, role: user.role, ulp: user.ulp }}
      />
      <SpreadsheetDialog
        open={spreadsheetOpen}
        onOpenChange={setSpreadsheetOpen}
        role={user.role}
        namaUser={user.nama}
      />
      {adaLaporan && (
        <AsistenAi open={aiOpen} onOpenChange={setAiOpen} laporanList={laporanList} />
      )}
      <PerbandinganPanel
        open={bandingOpen}
        onOpenChange={setBandingOpen}
        laporanList={laporanList}
        bulan={bulan}
        tahun={tahun}
      />
      {isAdmin && (
        <>
          <TargetDialog
            open={targetOpen}
            onOpenChange={setTargetOpen}
            onSaved={muatTarget}
            tahunAwal={laporanList[0]?.tahun}
          />
          <UsersDialog open={usersOpen} onOpenChange={setUsersOpen} selfUsername={user.username} />
        </>
      )}
    </div>
  );
}
