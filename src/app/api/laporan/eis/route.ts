import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";
import { EisParsed } from "@/lib/types";

export const maxDuration = 60;

function sanit(n: unknown): number | undefined {
  const v = Number(n);
  return isFinite(v) ? v : undefined;
}

/** POST lampirkan / ganti file EIS TUL III-07 pada laporan yang sudah
 *  tersimpan di database (dipakai saat EIS diunggah terpisah dari AP2T).
 *  Body: { bulan, tahun, eis: EisParsed }. Admin maupun ULP yang sudah login. */
export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  let body: { bulan?: number; tahun?: number; eis?: EisParsed };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const bulan = Number(body.bulan);
  const tahun = Number(body.tahun);
  const eis = body.eis;
  if (!(bulan >= 1 && bulan <= 12) || !(tahun >= 2000 && tahun <= 2100)) {
    return NextResponse.json({ error: "Periode bulan/tahun tidak valid." }, { status: 400 });
  }
  if (!eis || typeof eis.namaFile !== "string" || !Array.isArray(eis.baris) || eis.baris.length === 0) {
    return NextResponse.json({ error: "Data EIS tidak lengkap." }, { status: 400 });
  }

  const laporan = await db.laporan.findFirst({
    where: { bulan, tahun },
    orderBy: { uploadedAt: "desc" },
    include: { eis: { select: { id: true } } },
  });
  if (!laporan) {
    return NextResponse.json(
      {
        error:
          `Laporan AP2T ${bulan}/${tahun} belum tersimpan. Unggah file EIS bersama file Laporan 1 & 2 AP2T (LPB/PASCA/TOTAL) bulan yang sama, atau lampirkan setelah laporannya tersimpan.`,
      },
      { status: 404 }
    );
  }

  const ganti = Boolean(laporan.eis);
  await db.$transaction(async (tx) => {
    if (laporan.eis) await tx.eis.delete({ where: { id: laporan.eis!.id } });
    await tx.eis.create({
      data: {
        laporanId: laporan.id,
        namaFile: eis.namaFile,
        iii07NormalPlg: sanit(eis.iii07NormalPlg),
        iii07NormalTot: sanit(eis.iii07NormalTot),
        subTotal1Plg: sanit(eis.subTotal1Plg),
        subTotal1Kwh: sanit(eis.subTotal1Kwh),
        subTotal1Tot: sanit(eis.subTotal1Tot),
        subTotal2Plg: sanit(eis.subTotal2Plg),
        subTotal2Kwh: sanit(eis.subTotal2Kwh),
        subTotal2Tot: sanit(eis.subTotal2Tot),
        nettoPlg: sanit(eis.nettoPlg),
        nettoKwh: sanit(eis.nettoKwh),
        nettoTot: sanit(eis.nettoTot),
        iii09Hal1Plg: sanit(eis.iii09Hal1Plg),
        iii09Hal1Kwh: sanit(eis.iii09Hal1Kwh),
        iii09Hal1Beban: sanit(eis.iii09Hal1Beban),
        iii09Hal1KwhRp: sanit(eis.iii09Hal1KwhRp),
        iii09Hal1KvarhRp: sanit(eis.iii09Hal1KvarhRp),
        iii09Hal1Tot: sanit(eis.iii09Hal1Tot),
        selisihPlg: sanit(eis.selisihPlg),
        selisihKwh: sanit(eis.selisihKwh),
        selisihTot: sanit(eis.selisihTot),
        ytdLaluPlg: sanit(eis.ytdLaluPlg),
        ytdLaluKwh: sanit(eis.ytdLaluKwh),
        ytdLaluTot: sanit(eis.ytdLaluTot),
        ytdIniPlg: sanit(eis.ytdIniPlg),
        ytdIniKwh: sanit(eis.ytdIniKwh),
        ytdIniTot: sanit(eis.ytdIniTot),
        penerimaanRealKwh: sanit(eis.penerimaanRealKwh),
        penerimaanRealTot: sanit(eis.penerimaanRealTot),
        saldoDiMukaTot: sanit(eis.saldoDiMukaTot),
        lpbSkdirTot: sanit(eis.lpbSkdirTot),
        tokenPpobTot: sanit(eis.tokenPpobTot),
        baris: {
          create: eis.baris.slice(0, 300).map((r) => ({
            nomor: Math.round(Number(r.nomor) || 0),
            keterangan: String(r.keterangan ?? "-").slice(0, 500),
            seksi: String(r.seksi ?? "-").slice(0, 50),
            jmlPlg: sanit(r.jmlPlg),
            jmlDaya: sanit(r.jmlDaya),
            jmlKwh: sanit(r.jmlKwh),
            kelBkvarh: sanit(r.kelBkvarh),
            rpBeban: sanit(r.rpBeban),
            rpKwh: sanit(r.rpKwh),
            rpKvarh: sanit(r.rpKvarh),
            rpPtl: sanit(r.rpPtl),
          })),
        },
      },
    });
  });

  return NextResponse.json({ ok: true, ganti, unit: laporan.unit, bulan, tahun });
}
