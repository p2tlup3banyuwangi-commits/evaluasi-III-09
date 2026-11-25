"use client";

import {
  CheckCircle2,
  FileSearch,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatAngka, formatRupiah } from "@/lib/format";
import { KATEGORI_NAMA } from "@/lib/evaluasi";
import { LaporanDetail } from "@/lib/types";

function JudulKecil({ ikon, teks, anak }: { ikon: React.ReactNode; teks: string; anak?: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD400]/20 text-[#8a6d00]">
        {ikon}
      </div>
      <div>
        <h3 className="text-sm font-bold leading-tight sm:text-base">{teks}</h3>
        {anak && <p className="text-xs text-muted-foreground">{anak}</p>}
      </div>
    </div>
  );
}

/** Kartu validasi internal TOTAL = LPB + PASCA */
export function PanelValidasi({ detail }: { detail: LaporanDetail }) {
  const v = detail.validasi;
  const barisUjung = v.utama.length > 0 ? v.utama : null;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <JudulKecil
          ikon={v.adaTotalUpload && v.ok ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
          teks="Validasi Internal: TOTAL = LPB + Pasca"
          anak="konsistensi antar file laporan 1"
        />
        {v.adaTotalUpload ? (
          v.ok ? (
            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
              <CheckCircle2 className="mr-1 h-3 w-3" /> LULUS
            </Badge>
          ) : (
            <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
              <XCircle className="mr-1 h-3 w-3" /> SELISIH
            </Badge>
          )
        ) : (
          <Badge variant="outline">TOTAL otomatis</Badge>
        )}
      </div>

      {!v.adaTotalUpload && (
        <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
          File TOTAL tidak diunggah — angka TOTAL di dashboard dihitung otomatis dari LPB + PASCA,
          sehingga validasi antar file tidak berlaku.
        </p>
      )}

      {barisUjung && (
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {barisUjung
            .filter((x) => ["pelanggan", "kwh", "jumlah", "biayaBeban"].includes(x.field))
            .map((x) => (
              <div key={x.field} className="rounded-lg bg-slate-50 p-2 text-center">
                <p className="text-[10px] uppercase text-muted-foreground">{x.label}</p>
                <p className="text-sm font-bold tabular-nums">
                  {x.field === "kwh"
                    ? formatAngka(Math.round(x.selisih * 1000) / 1000)
                    : formatAngka(x.selisih)}
                </p>
                <p className="text-[10px] text-muted-foreground">selisih (Rp/kWh/…)</p>
              </div>
            ))}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-left text-[11px] uppercase text-muted-foreground">
            <tr>
              <th className="px-2.5 py-2">Golongan</th>
              <th className="px-2.5 py-2 text-right">TOTAL</th>
              <th className="px-2.5 py-2 text-right">LPB + Pasca</th>
              <th className="px-2.5 py-2 text-right">Selisih</th>
              <th className="px-2.5 py-2 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {v.kategori.map((k) => (
              <tr key={k.kategori} className="hover:bg-slate-50">
                <td className="px-2.5 py-1.5 font-medium">
                  {k.kategori} — {k.nama}
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{formatRupiah(k.total)}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{formatRupiah(k.lpbPlusPasca)}</td>
                <td className={`px-2.5 py-1.5 text-right tabular-nums ${k.ok ? "text-emerald-600" : "font-bold text-red-600"}`}>
                  {formatRupiah(k.selisih)}
                </td>
                <td className="px-2.5 py-1.5 text-center">
                  {k.ok ? (
                    <CheckCircle2 className="inline h-4 w-4 text-emerald-500" />
                  ) : (
                    <XCircle className="inline h-4 w-4 text-red-500" />
                  )}
                </td>
              </tr>
            ))}
            {barisUjung && (
              <tr className="bg-slate-50 font-semibold">
                <td className="px-2.5 py-1.5">JUMLAH (grand total)</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{formatRupiah(barisUjung.find((x) => x.field === "jumlah")?.total ?? 0)}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{formatRupiah(barisUjung.find((x) => x.field === "jumlah")?.lpbPlusPasca ?? 0)}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{formatRupiah(barisUjung.find((x) => x.field === "jumlah")?.selisih ?? 0)}</td>
                <td className="px-2.5 py-1.5 text-center">
                  {barisUjung.every((x) => x.ok) ? (
                    <CheckCircle2 className="inline h-4 w-4 text-emerald-500" />
                  ) : (
                    <XCircle className="inline h-4 w-4 text-red-500" />
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Kartu rekonsiliasi dengan EIS TUL III-07 */
export function PanelRekonsiliasi({ detail }: { detail: LaporanDetail }) {
  const eis = detail.eis;
  if (!eis) {
    return (
      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <JudulKecil ikon={<FileSearch className="h-4 w-4" />} teks="Rekonsiliasi EIS ↔ TUL III-09" anak="opsional: unggah file EIS TUL III-07" />
        <div className="flex h-[140px] items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
          File EIS TUL III-07 belum diunggah untuk periode ini.
        </div>
      </div>
    );
  }
  const barisRek: { label: string; plg?: number; kwh?: number; tot?: number; penanda?: "ok" | "selisih" }[] = [
    { label: "Penetapan (Sub Total 1, +)", plg: eis.subTotal1Plg, kwh: eis.subTotal1Kwh, tot: eis.subTotal1Tot },
    { label: "Pembatalan (Sub Total 2, −)", plg: eis.subTotal2Plg, kwh: eis.subTotal2Kwh, tot: eis.subTotal2Tot },
    { label: "Netto EIS (Sub 1 − Sub 2)", plg: eis.nettoPlg, kwh: eis.nettoKwh, tot: eis.nettoTot },
    { label: "TUL III-09 hal.1 versi EIS", plg: eis.iii09Hal1Plg, kwh: eis.iii09Hal1Kwh, tot: eis.iii09Hal1Tot },
    { label: "TUL III-09 unggahan dashboard", tot: eis.iii09Hal1Tot },
  ];
  const ok = Math.abs(eis.selisihTot ?? 0) <= 2;
  const selisih = ok;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <JudulKecil ikon={<FileSearch className="h-4 w-4" />} teks="Rekonsiliasi EIS ↔ TUL III-09" anak={eis.namaFile} />
        <Badge className={selisih ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-red-100 text-red-700 hover:bg-red-100"}>
          {selisih ? (
            <>
              <CheckCircle2 className="mr-1 h-3 w-3" /> SELISIH Rp 0
            </>
          ) : (
            <>
              <XCircle className="mr-1 h-3 w-3" /> SELISIH {formatRupiah(eis.selisihTot ?? 0)}
            </>
          )}
        </Badge>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-left text-[11px] uppercase text-muted-foreground">
            <tr>
              <th className="px-2.5 py-2">Uraian</th>
              <th className="px-2.5 py-2 text-right">Pelanggan</th>
              <th className="px-2.5 py-2 text-right">kWh</th>
              <th className="px-2.5 py-2 text-right">Rupiah</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {barisRek.map((r) => (
              <tr key={r.label} className="hover:bg-slate-50">
                <td className="px-2.5 py-1.5 font-medium">{r.label}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{r.plg !== undefined ? formatAngka(r.plg) : "-"}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">
                  {r.kwh !== undefined ? formatAngka(Math.round(r.kwh)) : "-"}
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{r.tot !== undefined ? formatRupiah(r.tot) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(eis.ytdIniTot !== undefined || eis.penerimaanRealTot !== undefined) && (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {eis.ytdIniTot !== undefined && (
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[10px] uppercase text-muted-foreground">Kumulatif s/d bln ini (hal.2)</p>
              <p className="text-sm font-bold tabular-nums">{formatRupiah(eis.ytdIniTot)}</p>
              {eis.ytdLaluTot !== undefined && (
                <p className="text-[11px] text-muted-foreground">bln lalu: {formatRupiah(eis.ytdLaluTot)}</p>
              )}
            </div>
          )}
          {eis.lpbSkdirTot !== undefined && (
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[10px] uppercase text-muted-foreground">Penjualan LPB III-09 (SKDIR 367)</p>
              <p className="text-sm font-bold tabular-nums">{formatRupiah(eis.lpbSkdirTot)}</p>
              {eis.tokenPpobTot !== undefined && (
                <p className="text-[11px] text-muted-foreground">pembelian token PPOB: {formatRupiah(eis.tokenPpobTot)}</p>
              )}
            </div>
          )}
          {eis.penerimaanRealTot !== undefined && (
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[10px] uppercase text-muted-foreground">Penerimaan real token LPB</p>
              <p className="text-sm font-bold tabular-nums">{formatRupiah(eis.penerimaanRealTot)}</p>
              {eis.saldoDiMukaTot !== undefined && (
                <p className="text-[11px] text-muted-foreground">penerimaan di muka: {formatRupiah(eis.saldoDiMukaTot)}</p>
              )}
            </div>
          )}
        </div>
      )}
      <p className="mt-2 text-[11px] text-muted-foreground">
        Rekonsiliasi membandingkan rekap EIS (penetapan − pembatalan) dengan laporan III-09; baris
        SELISIH pada file EIS: pelanggan {formatAngka(eis.selisihPlg ?? 0)}, kWh {formatAngka(Math.round(eis.selisihKwh ?? 0))}, rupiah {formatRupiah(eis.selisihTot ?? 0)}.
      </p>
    </div>
  );
}
