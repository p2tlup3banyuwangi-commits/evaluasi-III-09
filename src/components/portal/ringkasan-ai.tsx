"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { AlertCircle, Copy, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { NAMA_BULAN } from "@/lib/format";
import { LaporanDetail } from "@/lib/types";

interface RingkasanAiProps {
  detail: LaporanDetail;
}

interface CacheRingkasan {
  teks: string;
  periode: string;
  waktu: string;
}

function bacaCache(id: string): CacheRingkasan | null {
  try {
    const raw = localStorage.getItem(`tul09-ai-ringkasan-${id}`);
    return raw ? (JSON.parse(raw) as CacheRingkasan) : null;
  } catch {
    return null;
  }
}

export function RingkasanAi({ detail }: RingkasanAiProps) {
  const [hasil, setHasil] = useState<CacheRingkasan | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<{ pesan: string; butuhKey: boolean } | null>(null);
  const [sudah, setSudah] = useState(false);

  useEffect(() => {
    setHasil(bacaCache(detail.id));
    setGalat(null);
    setSudah(false);
  }, [detail.id]);

  async function buat() {
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch("/api/ai/ringkasan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulan: detail.bulan, tahun: detail.tahun }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGalat({ pesan: data.error || "Gagal membuat ringkasan.", butuhKey: Boolean(data.butuhKey) || res.status === 503 });
        return;
      }
      const cache: CacheRingkasan = {
        teks: String(data.ringkasan ?? ""),
        periode: String(data.periode ?? ""),
        waktu: new Date().toISOString(),
      };
      try {
        localStorage.setItem(`tul09-ai-ringkasan-${detail.id}`, JSON.stringify(cache));
      } catch {
        /* penyimpanan penuh */
      }
      setHasil(cache);
      setSudah(true);
      toast.success("Ringkasan AI selesai.");
    } catch {
      setGalat({ pesan: "Koneksi ke server terputus. Coba lagi.", butuhKey: false });
    } finally {
      setMemuat(false);
    }
  }

  async function salin() {
    if (!hasil) return;
    try {
      await navigator.clipboard.writeText(hasil.teks);
      toast.success("Ringkasan disalin ke papan klip.");
    } catch {
      toast.error("Peramban menolak akses papan klip.");
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FFD400]/40 bg-gradient-to-br from-[#FFF9E6] via-white to-white p-4 shadow-sm">
      <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#FFD400]/20 blur-2xl" />
      <div className="relative mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#FFD400] to-[#e0b400] text-[#0f172a] shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold leading-tight sm:text-base">
              Ringkasan AI — {NAMA_BULAN[detail.bulan - 1]} {detail.tahun}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              disusun Gemini dari data laporan tersimpan
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasil && !sudah && (
            <Badge variant="outline" className="text-[10px] text-muted-foreground">
              tersimpan
            </Badge>
          )}
          <Button
            size="sm"
            onClick={buat}
            disabled={memuat}
            className="bg-[#0f172a] font-semibold text-white hover:bg-[#1e293b]"
          >
            {memuat ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Menyusun...
              </>
            ) : hasil ? (
              <>
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Buat Ulang
              </>
            ) : (
              <>
                <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Buat Ringkasan
              </>
            )}
          </Button>
        </div>
      </div>

      {galat && (
        <div className="mt-1 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {galat.pesan}
            {galat.butuhKey && (
              <span className="mt-1 block text-[12px] text-red-700">
                Pasang <span className="font-mono">GEMINI_API_KEY</span> di Vercel (Settings &gt; Environment
                Variables) lalu Redeploy — lihat panduan yang disertakan.
              </span>
            )}
          </span>
        </div>
      )}

      {hasil && !galat && (
        <div className="relative mt-1">
          <p className="whitespace-pre-wrap rounded-xl border border-[#FFD400]/30 bg-white/80 p-3 text-[13px] leading-relaxed text-slate-800">
            {hasil.teks}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={salin}>
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Salin
            </Button>
            <span className="text-[11px] text-muted-foreground">
              {new Date(hasil.waktu).toLocaleString("id-ID", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
