"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

const NAMA_BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

interface Tautan {
  id: string;
  judul: string;
  url: string;
  tahun: number | null;
  kategori: string | null;
  oleh: string | null;
}

interface Bacaan {
  dibacaPada: string;
  jumlahSheet: number;
  sheets: { nama: string; baris: number; kolom: number }[];
  metrik: {
    sheet: string;
    label: string;
    nilai: number[];
    nilaiBulan: number | null;
    nilaiBulanLalu: number | null;
  }[];
  pratinjau: { sheet: string; baris: string[][] };
  bulan: number | null;
  tahun: number | null;
  periodeDikenali: boolean;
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

/** Bagian dashboard: data real-time dari Google Sheets yang terhubung.
 *  Mengikuti periode GLOBAL (bulan & tahun terpisah di PeriodeBar). */
export function SpreadsheetDashboard({
  bulan,
  tahun,
  onBukaKelola,
}: {
  bulan: number;
  tahun: number;
  onBukaKelola: () => void;
}) {
  const [links, setLinks] = useState<Tautan[]>([]);
  const [bacaan, setBacaan] = useState<Record<string, Bacaan>>({});
  const [gagal, setGagal] = useState<Record<string, string>>({});
  const [membaca, setMembaca] = useState<string | null>(null);
  const [memuatDaftar, setMemuatDaftar] = useState(true);
  const [perbaruiSemua, setPerbaruiSemua] = useState(false);
  const [daftarAwal, setDaftarAwal] = useState(false);
  // Daftar links terbaru untuk efek baca periode tanpa memicu ulang
  const linksRef = useRef<Tautan[]>([]);

  const muatLinks = useCallback(async (): Promise<Tautan[]> => {
    setMemuatDaftar(true);
    try {
      const res = await fetch("/api/spreadsheet");
      const data = await res.json();
      if (res.ok) {
        setLinks(data.links ?? []);
        return data.links ?? [];
      }
      return [];
    } catch {
      return [];
    } finally {
      setMemuatDaftar(false);
    }
  }, []);

  const baca = useCallback(
    async (l: Tautan, b: number, t: number): Promise<boolean> => {
      setMembaca(l.id);
      try {
        const res = await fetch(`/api/spreadsheet/baca?id=${l.id}&bulan=${b}&tahun=${t}`);
        const data = await res.json();
        if (res.ok) {
          setBacaan((p) => ({ ...p, [l.id]: data as Bacaan }));
          setGagal((p) => {
            const q = { ...p };
            delete q[l.id];
            return q;
          });
          return true;
        }
        setGagal((p) => ({ ...p, [l.id]: data.error || "Gagal membaca spreadsheet." }));
        return false;
      } catch {
        setGagal((p) => ({ ...p, [l.id]: "Gagal membaca spreadsheet (jaringan)." }));
        return false;
      } finally {
        setMembaca(null);
      }
    },
    []
  );

  // Muat daftar tautan sekali setelah halaman dibuka
  useEffect(() => {
    let batal = false;
    muatLinks().then((daftar) => {
      if (!batal) {
        setLinks(daftar);
        setDaftarAwal(true);
      }
    });
    return () => {
      batal = true;
    };
  }, [muatLinks]);

  // Baca otomatis setiap kali periode GLOBAL berubah (maks 3 tautan terbaru)
  useEffect(() => {
    if (!daftarAwal) return;
    let batal = false;
    (async () => {
      const daftar = linksRef.current;
      for (const l of daftar.slice(0, 3)) {
        if (batal) return;
        await baca(l, bulan, tahun);
      }
    })();
    return () => {
      batal = true;
    };
  }, [bulan, tahun, daftarAwal, baca]);

  useEffect(() => {
    linksRef.current = links;
  }, [links]);

  async function perbaruiSemuaData() {
    setPerbaruiSemua(true);
    let gagalCount = 0;
    for (const l of links) {
      const ok = await baca(l, bulan, tahun);
      if (!ok) gagalCount += 1;
    }
    setPerbaruiSemua(false);
    if (gagalCount === 0) toast.success("Semua spreadsheet dibaca ulang dari Google.");
    else if (gagalCount === links.length) toast.error("Semua gagal dibaca — periksa setelan berbagi sheet.");
    else toast.warning(`${links.length - gagalCount} berhasil, ${gagalCount} gagal dibaca.`);
  }

  // Belum ada tautan: panel kecil ajakan
  if (!memuatDaftar && links.length === 0) {
    return (
      <section className="mb-5 flex flex-col items-start justify-between gap-2 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
          </div>
          <div>
            <p className="text-sm font-semibold">Data Spreadsheet Terhubung</p>
            <p className="text-xs text-muted-foreground">
              Belum ada tautan Google Sheets. Tempel tautan sheet monitoring agar isinya tampil
              real-time di dashboard ini.
            </p>
          </div>
        </div>
        <Button size="sm" onClick={onBukaKelola} className="bg-[#FFD400] font-semibold text-[#0f172a] hover:bg-[#f1c800]">
          <Link2 className="mr-1.5 h-4 w-4" /> Konek Sheets
        </Button>
      </section>
    );
  }

  return (
    <section className="mb-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          Data Spreadsheet Terhubung
          <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-[10px] font-medium text-emerald-700">
            REAL-TIME dari Google
          </Badge>
          <Badge variant="outline" className="border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-600">
            Periode: {NAMA_BULAN_SINGKAT[bulan - 1]} {tahun}
          </Badge>
        </h2>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={perbaruiSemuaData}
            disabled={perbaruiSemua || memuatDaftar}
          >
            {perbaruiSemua ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            )}
            Perbarui Semua
          </Button>
          <Button variant="outline" size="sm" onClick={onBukaKelola}>
            <Link2 className="mr-1.5 h-3.5 w-3.5" /> Kelola
          </Button>
        </div>
      </div>

      {memuatDaftar ? (
        <div className="flex items-center gap-2 rounded-2xl border bg-white p-5 text-sm text-muted-foreground shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar spreadsheet...
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {links.map((l) => {
            const b = bacaan[l.id];
            const sedangBaca = membaca === l.id || perbaruiSemua;
            return (
              <div key={l.id} className="flex flex-col rounded-2xl border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold" title={l.judul}>
                      {l.judul}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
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
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => baca(l, bulan, tahun)}
                    disabled={sedangBaca}
                    title="Baca ulang dari Google"
                    className="shrink-0"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${sedangBaca ? "animate-spin" : ""}`} />
                  </Button>
                </div>

                {gagal[l.id] ? (
                  <p className="mt-3 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-700">{gagal[l.id]}</p>
                ) : !b ? (
                  <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Membaca isi sheet dari Google...
                  </div>
                ) : (
                  <div className="mt-3 flex-1 space-y-2">
                    <p className="text-[11px] font-medium text-emerald-700">
                      Dibaca langsung dari Google: {formatWaktu(b.dibacaPada)} · {b.jumlahSheet} sheet
                    </p>

                    {b.metrik.length > 0 ? (
                      <div className="overflow-hidden rounded-lg border">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-slate-50 text-slate-500">
                            <tr>
                              <th className="px-2 py-1.5 font-medium">Metrik</th>
                              <th className="px-2 py-1.5 text-right font-medium">
                                {b.periodeDikenali && b.bulan
                                  ? NAMA_BULAN_SINGKAT[b.bulan - 1]
                                  : "Nilai terakhir"}
                              </th>
                              {b.periodeDikenali &&
                                b.bulan !== null &&
                                b.bulan > 1 && (
                                  <th className="px-2 py-1.5 text-right font-medium">
                                    {NAMA_BULAN_SINGKAT[b.bulan - 2]}
                                  </th>
                                )}
                            </tr>
                          </thead>
                          <tbody>
                            {b.metrik.slice(0, 5).map((m, i) => (
                              <tr key={i} className="border-t">
                                <td className="max-w-[180px] truncate px-2 py-1 font-medium" title={m.label}>
                                  {m.label}
                                </td>
                                <td className="whitespace-nowrap px-2 py-1 text-right font-semibold tabular-nums text-slate-800">
                                  {b.periodeDikenali
                                    ? m.nilaiBulan !== null
                                      ? fmtAngka(m.nilaiBulan)
                                      : "-"
                                    : m.nilai.slice(-2).map(fmtAngka).join(" · ")}
                                </td>
                                {b.periodeDikenali &&
                                  b.bulan !== null &&
                                  b.bulan > 1 && (
                                    <td className="whitespace-nowrap px-2 py-1 text-right tabular-nums text-slate-500">
                                      {m.nilaiBulanLalu !== null ? fmtAngka(m.nilaiBulanLalu) : "-"}
                                    </td>
                                  )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Tidak ada baris metrik yang dikenali otomatis di sheet ini.
                      </p>
                    )}

                    {b.metrik.length > 5 && (
                      <details>
                        <summary className="cursor-pointer text-[11px] font-medium text-slate-500">
                          Tampilkan {Math.min(b.metrik.length - 5, 20)} metrik lainnya
                        </summary>
                        <div className="mt-1 space-y-0.5">
                          {b.metrik.slice(5, 25).map((m, i) => (
                            <p key={i} className="truncate text-[11px] text-slate-600">
                              <span className="text-slate-400">[{m.sheet}]</span> {m.label}:{" "}
                              <span className="tabular-nums">
                                {b.periodeDikenali
                                  ? `${m.nilaiBulan !== null ? fmtAngka(m.nilaiBulan) : "-"}${m.nilaiBulanLalu !== null ? ` · ${fmtAngka(m.nilaiBulanLalu)}` : ""}`
                                  : m.nilai.slice(-2).map(fmtAngka).join(" · ")}
                              </span>
                            </p>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between border-t pt-2">
                  <span className="text-[10px] text-muted-foreground">
                    {bacaan[l.id]
                      ? `${bacaan[l.id].sheets.length} sheet · oleh ${l.oleh ?? "-"}`
                      : `oleh ${l.oleh ?? "-"}`}
                  </span>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" /> Buka di Google
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
