"use client";

import {
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Users,
  Wallet,
  Zap,
  Sparkles,
} from "lucide-react";
import { buatSorotan } from "@/lib/evaluasi";
import { LaporanDetail } from "@/lib/types";

const IKON: Record<string, React.ReactNode> = {
  zap: <Zap className="h-4 w-4" />,
  users: <Users className="h-4 w-4" />,
  trend: <TrendingUp className="h-4 w-4" />,
  check: <CheckCircle2 className="h-4 w-4" />,
  alert: <AlertTriangle className="h-4 w-4" />,
  wallet: <Wallet className="h-4 w-4" />,
};

export function SorotanPanel({ detail }: { detail: LaporanDetail }) {
  const sorotan = buatSorotan(detail);
  if (sorotan.length === 0) return null;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD400] text-[#0f172a]">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold leading-tight sm:text-base">Sorotan &amp; Evaluasi Otomatis</h3>
          <p className="text-xs text-muted-foreground">ringkasan temuan penting dari data laporan</p>
        </div>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {sorotan.map((s, i) => (
          <li
            key={i}
            className={`flex items-start gap-2 rounded-xl p-3 text-xs leading-relaxed sm:text-[13px] ${
              s.ikon === "alert"
                ? "bg-red-50 text-red-900"
                : s.ikon === "check"
                  ? "bg-emerald-50 text-emerald-900"
                  : "bg-slate-50 text-slate-700"
            }`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                s.ikon === "alert"
                  ? "bg-red-100 text-red-600"
                  : s.ikon === "check"
                    ? "bg-emerald-100 text-emerald-600"
                    : "bg-[#FFD400]/40 text-[#8a6d00]"
              }`}
            >
              {IKON[s.ikon]}
            </span>
            {s.teks}
          </li>
        ))}
      </ul>
    </div>
  );
}
