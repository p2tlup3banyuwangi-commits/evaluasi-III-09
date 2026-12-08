import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest, isAdminRequest } from "@/lib/auth";
import { hitungValidasi } from "@/lib/evaluasi";
import { BagianAp2t, EisParsed, LaporanDetail } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

/** GET detail lengkap satu laporan — wajib login */
export async function GET(request: NextRequest, ctx: Ctx) {
  if (!getSesiRequest(request)) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const { id } = await ctx.params;
  const l = await db.laporan.findUnique({
    where: { id },
    include: {
      bagian: { include: { baris: { orderBy: { urutan: "asc" } } } },
      eis: { include: { baris: { orderBy: { nomor: "asc" } } } },
    },
  });
  if (!l) return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });

  const bagian: BagianAp2t[] = l.bagian.map((b) => ({
    jenis: b.jenis as BagianAp2t["jenis"],
    tipe: b.tipe as BagianAp2t["tipe"],
    sumber: b.sumber as BagianAp2t["sumber"],
    baris: b.baris.map((r) => ({
      label: r.label,
      kategori: r.kategori,
      jenisBaris: r.jenisBaris as BarisJenis,
      urutan: r.urutan,
      pelanggan: r.pelanggan ?? undefined,
      daya: r.daya ?? undefined,
      kwh: r.kwh ?? undefined,
      kwhLwbp: r.kwhLwbp ?? undefined,
      kwhWbp: r.kwhWbp ?? undefined,
      kvarh: r.kvarh ?? undefined,
      biayaBeban: r.biayaBeban ?? undefined,
      biayaKwh: r.biayaKwh ?? undefined,
      biayaKvarh: r.biayaKvarh ?? undefined,
      ttlb: r.ttlb ?? undefined,
      jumlah: r.jumlah ?? undefined,
      vaPerPel: r.vaPerPel ?? undefined,
      kwhPerPel: r.kwhPerPel ?? undefined,
      rpPerKwh: r.rpPerKwh ?? undefined,
      jamNyala: r.jamNyala ?? undefined,
      kwhYtd: r.kwhYtd ?? undefined,
      kvarhYtd: r.kvarhYtd ?? undefined,
      bebanYtd: r.bebanYtd ?? undefined,
      kwhBiayaYtd: r.kwhBiayaYtd ?? undefined,
      kvarhBiayaYtd: r.kvarhBiayaYtd ?? undefined,
      ttlbYtd: r.ttlbYtd ?? undefined,
      jumlahYtd: r.jumlahYtd ?? undefined,
      rpPerKwhYtd: r.rpPerKwhYtd ?? undefined,
    })),
  }));

  const eis: EisParsed | null = l.eis
    ? {
        namaFile: l.eis.namaFile,
        iii07NormalPlg: l.eis.iii07NormalPlg ?? undefined,
        iii07NormalTot: l.eis.iii07NormalTot ?? undefined,
        subTotal1Plg: l.eis.subTotal1Plg ?? undefined,
        subTotal1Kwh: l.eis.subTotal1Kwh ?? undefined,
        subTotal1Tot: l.eis.subTotal1Tot ?? undefined,
        subTotal2Plg: l.eis.subTotal2Plg ?? undefined,
        subTotal2Kwh: l.eis.subTotal2Kwh ?? undefined,
        subTotal2Tot: l.eis.subTotal2Tot ?? undefined,
        nettoPlg: l.eis.nettoPlg ?? undefined,
        nettoKwh: l.eis.nettoKwh ?? undefined,
        nettoTot: l.eis.nettoTot ?? undefined,
        iii09Hal1Plg: l.eis.iii09Hal1Plg ?? undefined,
        iii09Hal1Kwh: l.eis.iii09Hal1Kwh ?? undefined,
        iii09Hal1Beban: l.eis.iii09Hal1Beban ?? undefined,
        iii09Hal1KwhRp: l.eis.iii09Hal1KwhRp ?? undefined,
        iii09Hal1KvarhRp: l.eis.iii09Hal1KvarhRp ?? undefined,
        iii09Hal1Tot: l.eis.iii09Hal1Tot ?? undefined,
        selisihPlg: l.eis.selisihPlg ?? undefined,
        selisihKwh: l.eis.selisihKwh ?? undefined,
        selisihTot: l.eis.selisihTot ?? undefined,
        ytdLaluPlg: l.eis.ytdLaluPlg ?? undefined,
        ytdLaluKwh: l.eis.ytdLaluKwh ?? undefined,
        ytdLaluTot: l.eis.ytdLaluTot ?? undefined,
        ytdIniPlg: l.eis.ytdIniPlg ?? undefined,
        ytdIniKwh: l.eis.ytdIniKwh ?? undefined,
        ytdIniTot: l.eis.ytdIniTot ?? undefined,
        penerimaanRealKwh: l.eis.penerimaanRealKwh ?? undefined,
        penerimaanRealTot: l.eis.penerimaanRealTot ?? undefined,
        saldoDiMukaTot: l.eis.saldoDiMukaTot ?? undefined,
        lpbSkdirTot: l.eis.lpbSkdirTot ?? undefined,
        tokenPpobTot: l.eis.tokenPpobTot ?? undefined,
        baris: l.eis.baris.map((r) => ({
          nomor: r.nomor,
          keterangan: r.keterangan,
          seksi: r.seksi,
          jmlPlg: r.jmlPlg ?? undefined,
          jmlDaya: r.jmlDaya ?? undefined,
          jmlKwh: r.jmlKwh ?? undefined,
          kelBkvarh: r.kelBkvarh ?? undefined,
          rpBeban: r.rpBeban ?? undefined,
          rpKwh: r.rpKwh ?? undefined,
          rpKvarh: r.rpKvarh ?? undefined,
          rpPtl: r.rpPtl ?? undefined,
        })),
      }
    : null;

  const detail: LaporanDetail = {
    id: l.id,
    bulan: l.bulan,
    tahun: l.tahun,
    unit: l.unit,
    uid: l.uid,
    pembukuan: l.pembukuan,
    status: l.status,
    oleh: l.oleh,
    uploadedAt: l.uploadedAt.toISOString(),
    bagian,
    eis,
    validasi: hitungValidasi(bagian),
  };
  return NextResponse.json({ laporan: detail });
}

type BarisJenis = "detail" | "subtotal" | "total";

/** DELETE satu laporan (admin) */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Hanya admin yang dapat menghapus laporan." }, { status: 401 });
  }
  const { id } = await ctx.params;
  const l = await db.laporan.findUnique({ where: { id } });
  if (!l) return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  await db.laporan.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
