"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BarChart3,
  Eye,
  EyeOff,
  FileCheck2,
  Loader2,
  Lock,
  Target,
  Upload,
  User,
  Zap,
} from "lucide-react";

interface LoginScreenProps {
  onSuccess: (user: {
    nama: string;
    role: "ADMIN" | "UP3" | "ULP";
    ulp: string | null;
    username: string;
  }) => void;
}

const FITUR = [
  {
    icon: Upload,
    judul: "Unggah Excel Bulanan",
    teks: "Laporan 1 & 2 AP2T: LPB, PASCA-NORMAL, TOTAL, plus EIS TUL III-07",
  },
  {
    icon: FileCheck2,
    judul: "Validasi Otomatis",
    teks: "TOTAL = LPB + Pasca dicek per golongan & per field, selisih langsung tampil",
  },
  {
    icon: BarChart3,
    judul: "Analisis Interaktif",
    teks: "Komposisi golongan, tren bulanan, rata-rata konsumsi & rekonsiliasi EIS",
  },
  {
    icon: Target,
    judul: "Evaluasi Target",
    teks: "Bandingkan realisasi pendapatan terhadap target bulanan & kumulatif",
  },
];

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        return;
      }
      onSuccess(data.user);
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Panel kiri: branding PLN */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#0b1b34] via-[#0f172a] to-[#133072] lg:flex lg:flex-col lg:justify-between">
        {/* dekorasi */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#FFD400]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-[28rem] w-[28rem] rounded-full bg-amber-400/10 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(#FFD400 1px, transparent 1px), linear-gradient(90deg, #FFD400 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />

        <div className="relative p-10">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFD400] shadow-lg shadow-amber-500/20">
              <Zap className="h-7 w-7 text-[#0f172a]" fill="#0f172a" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide text-white">PLN · PORTAL INTERNAL</p>
              <p className="text-xs text-slate-400">Laporan Penjualan Tenaga Listrik</p>
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-14 max-w-lg text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl"
          >
            Dashboard Evaluasi{" "}
            <span className="relative inline-block text-[#FFD400]">
              TUL III-09
              <span className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-[#FFD400]/60" />
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-5 max-w-md text-sm leading-relaxed text-slate-300"
          >
            Unggah file Excel laporan bulanan, sistem membaca LPB, Pascabayar, dan Total secara
            otomatis — lalu menyajikan analisis yang mudah dibaca untuk review manajemen.
          </motion.p>

          <div className="mt-10 space-y-4">
            {FITUR.map((f, i) => (
              <motion.div
                key={f.judul}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.35 + i * 0.12 }}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFD400]/15">
                  <f.icon className="h-4.5 w-4.5 text-[#FFD400]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{f.judul}</p>
                  <p className="text-xs leading-relaxed text-slate-400">{f.teks}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="relative px-10 pb-8 text-xs text-slate-500">
          <div className="h-px w-full bg-gradient-to-r from-[#FFD400]/50 to-transparent" />
          <p className="mt-4">
            TUL III-09 AP2T Versi Pusat · Validasi TOTAL = LPB + Pasca · Rekonsiliasi EIS TUL III-07
          </p>
        </div>
      </div>

      {/* Panel kanan: formulir */}
      <div className="relative flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#FFD400]/20 blur-3xl" />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative w-full max-w-md"
        >
          {/* Logo untuk mobile */}
          <div className="mb-8 flex flex-col items-center lg:mb-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f172a] shadow-lg">
              <Zap className="h-8 w-8 text-[#FFD400]" fill="#FFD400" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">Selamat Datang</h2>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Masuk untuk mengunggah &amp; meninjau laporan TUL III-09
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8"
          >
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="mis. admin atau ulp1"
                  className="h-11 pl-9"
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type={lihatSandi ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="h-11 pl-9 pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setLihatSandi((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={lihatSandi ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {lihatSandi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !username || !password}
              className="h-11 w-full bg-[#FFD400] text-base font-bold text-[#0f172a] shadow-md shadow-amber-500/20 transition hover:bg-[#f1c800]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memproses...
                </>
              ) : (
                <>
                  <Zap className="mr-2 h-4 w-4" fill="#0f172a" /> Masuk Dashboard
                </>
              )}
            </Button>

            <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <p>
                <span className="font-medium text-slate-700">Tiga peran:</span>{" "}
                <span className="font-mono">ADMIN</span> (penuh),{" "}
                <span className="font-mono">UP3</span> (pengelola unit),{" "}
                <span className="font-mono">ULP</span> (petugas) — semua masuk lewat satu pintu ini.
              </p>
              <p className="mt-1">
                <span className="font-medium text-slate-700">Akses awal:</span>{" "}
                <span className="font-mono">admin / admin123</span> — akun UP3 &amp; ULP dibuat{" "}
                <b>hanya oleh admin</b> melalui menu <span className="font-medium">Pengguna</span>.
              </p>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Dashboard Evaluasi TUL III-09 · PT PLN (Persero)
          </p>
        </motion.div>
      </div>
    </div>
  );
}
