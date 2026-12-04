"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Loader2, Printer, Sparkles, Trash2, Zap, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { NAMA_BULAN, formatTanggal } from "@/lib/format";
import { LaporanDetail, LaporanRingkas } from "@/lib/types";
import { KpiCards } from "./kpi-cards";
import {
  GrafikKomposisi,
  GrafikLpbPasca,
  GrafikRataRata,
  GrafikTopGolongan,
  GrafikTren,
  KumulatifPanel,
} from "./grafik";
import { PanelRekonsiliasi, PanelValidasi } from "./panel-validasi";
import { SorotanPanel } from "./sorotan-panel";
import { TabelDetail } from "./tabel-detail";
import { RingkasanAi } from "./ringkasan-ai";

interface DashboardProps {
  laporanList: LaporanRingkas[];
  targets: { bulan: number; tahun: number; nilai: number }[];
  isAdmin: boolean;
  /** Periode GLOBAL terpilih (bulan & tahun terpisah di PeriodeBar) */
  bulan: number;
  tahun: number;
  onRefresh: () => void;
  onBukaAsistenAi: () => void;
}

export function Dashboard({ laporanList, targets, isAdmin, bulan, tahun, onRefresh, onBukaAsistenAi }: DashboardProps) {
  const [cacheDetail, setCacheDetail] = useState<Record<string, LaporanDetail>>({});
  const [hapusBuka, setHapusBuka] = useState(false);

  // Ikuti periode GLOBAL: laporan yang cocok dengan bulan+tahun terpilih
  const efektifId =
    laporanList.find((l) => l.bulan === bulan && l.tahun === tahun)?.id ?? null;

  useEffect(() => {
    if (!efektifId || cacheDetail[efektifId]) return;
    let batal = false;
    fetch(`/api/laporan/${efektifId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!batal && d.laporan) {
          setCacheDetail((c) => ({ ...c, [efektifId]: d.laporan as LaporanDetail }));
        }
      })
      .catch(() => undefined);
    return () => {
      batal = true;
    };
  }, [efektifId, cacheDetail]);

  const detail = efektifId ? cacheDetail[efektifId] ?? null : null;
  const memuat = Boolean(efektifId) && !detail;

  const sebelumnya = useMemo(() => {
    if (!detail) return null;
    const kini = detail.tahun * 12 + detail.bulan;
    return (
      laporanList.find((l) => l.tahun * 12 + l.bulan < kini) ?? null
    );
  }, [detail, laporanList]);

  const targetBulan = useMemo(() => {
    if (!detail) return null;
    return targets.find((t) => t.bulan === detail.bulan && t.tahun === detail.tahun)?.nilai ?? null;
  }, [detail, targets]);

  const targetYtd = useMemo(() => {
    if (!detail) return null;
    return targets
      .filter((t) => t.tahun === detail.tahun && t.bulan <= detail.bulan)
      .reduce((a, b) => a + b.nilai, 0) || null;
  }, [detail, targets]);

  async function hapus() {
    if (!detail) return;
    const res = await fetch(`/api/laporan/${detail.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success(`Laporan ${NAMA_BULAN[detail.bulan - 1]} ${detail.tahun} dihapus.`);
      setCacheDetail((c) => {
        const next = { ...c };
        delete next[detail.id];
        return next;
      });
      onRefresh();
    } else {
      const d = await res.json();
      toast.error(d.error || "Gagal menghapus laporan.");
    }
    setHapusBuka(false);
  }

  if (laporanList.length === 0) return null;

  // Periode terpilih belum punya laporan AP2T: tampilkan kartu petunjuk,
  // panel Sheets & SIMPEL-S di bawahnya tetap menampilkan data periode ini.
  if (!efektifId) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-white/70 p-8 text-center shadow-sm">
        <FileSpreadsheet className="h-8 w-8 text-amber-500" />
        <div>
          <p className="text-base font-bold">
            Belum ada laporan AP2T periode {NAMA_BULAN[bulan - 1]} {tahun}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Panel Google Sheets &amp; SIMPEL-S di bagian bawah tetap menampilkan data periode ini.
            Unggah file Excel Laporan 1 &amp; 2 untuk mengisi dashboard AP2T periode terpilih.
          </p>
        </div>
        <Badge variant="outline" className="text-xs">
          Laporan tersedia: {laporanList.map((l) => `${NAMA_BULAN[l.bulan - 1].slice(0, 3)} ${l.tahun}`).join(", ")}
        </Badge>
      </div>
    );
  }

  const periodeLabel = detail ? `${NAMA_BULAN[detail.bulan - 1]} ${detail.tahun}` : "";
  const terpilih = laporanList.find((l) => l.id === efektifId);

  return (
    <div className="space-y-4">
      {/* Bilah kendali periode — pilihan periode ada di PeriodeBar global di atas */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="gap-1 bg-[#0f172a] px-3 py-1.5 text-xs font-bold text-white">
            {NAMA_BULAN[bulan - 1]} {tahun}
          </Badge>
          {terpilih && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="gap-1 text-xs">
                <Zap className="h-3 w-3 text-amber-500" /> {terpilih.uid} · {terpilih.unit}
              </Badge>
              {terpilih.status && <Badge variant="outline" className="text-xs">Status: {terpilih.status}</Badge>}
              {!terpilih.punyaLpb || !terpilih.punyaPasca ? (
                <Badge variant="outline" className="text-xs text-amber-600">file LPB/PASCA belum lengkap</Badge>
              ) : null}
              {terpilih.punyaEis && <Badge variant="outline" className="text-xs">EIS III-07</Badge>}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {detail && (
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Diunggah {formatTanggal(detail.uploadedAt)}
              {detail.oleh ? ` oleh ${detail.oleh}` : ""}
            </span>
          )}
          <Button
            size="sm"
            onClick={onBukaAsistenAi}
            className="bg-gradient-to-r from-[#b78900] to-[#d4a017] font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Asisten AI
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-3.5 w-3.5" /> Cetak Laporan
          </Button>
          {isAdmin && detail && (
            <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setHapusBuka(true)}>
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Hapus
            </Button>
          )}
        </div>
      </div>

      {memuat || !detail ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
      ) : (
        <>
          <KpiCards detail={detail} sebelumnya={sebelumnya} targetBulan={targetBulan} targetYtd={targetYtd} />
          <RingkasanAi detail={detail} />
          <SorotanPanel detail={detail} />
          <div className="grid gap-4 lg:grid-cols-2">
            <GrafikKomposisi detail={detail} />
            <GrafikTopGolongan detail={detail} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <GrafikLpbPasca detail={detail} />
            <GrafikTren laporans={laporanList} bulanAktif={periodeLabel} />
          </div>
          <GrafikRataRata detail={detail} />
          <KumulatifPanel detail={detail} />
          <div className="grid gap-4 lg:grid-cols-2">
            <PanelValidasi detail={detail} />
            <PanelRekonsiliasi detail={detail} />
          </div>
          <TabelDetail detail={detail} />
        </>
      )}

      <AlertDialog open={hapusBuka} onOpenChange={setHapusBuka}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus laporan {periodeLabel}?</AlertDialogTitle>
            <AlertDialogDescription>
              Seluruh data (Laporan 1, Laporan 2, dan EIS) untuk periode ini akan dihapus permanen.
              Anda bisa mengunggah ulang filenya kapan saja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={hapus}>
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
