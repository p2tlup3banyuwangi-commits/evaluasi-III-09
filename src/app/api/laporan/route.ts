import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";
import { ParsedGroup } from "@/lib/types";

/** GET daftar laporan (ringkas) untuk pilihan periode & tren — wajib login */
export async function GET(request: NextRequest) {
  if (!getSesiRequest(request)) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const laporans = await db.laporan.findMany({
    orderBy: [{ tahun: "desc" }, { bulan: "desc" }],
    include: {
      bagian: { include: { baris: { where: { jenisBaris: "total" } } } },
      eis: { select: { id: true } },
    },
  });

  const hasil = laporans.map((l) => {
    const totalLap1 = l.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL");
    const grand = totalLap1?.baris.find((b) => b.jenisBaris === "total");
    const totalLap2 = l.bagian.find((b) => b.tipe === "LAP2" && b.jenis === "TOTAL");
    const grand2 = totalLap2?.baris.find((b) => b.jenisBaris === "total");
    const jumlah = grand?.jumlah ?? null;
    const kwh = grand?.kwh ?? null;
    return {
      id: l.id,
      bulan: l.bulan,
      tahun: l.tahun,
      unit: l.unit,
      uid: l.uid,
      status: l.status,
      uploadedAt: l.uploadedAt.toISOString(),
      punyaLpb: l.bagian.some((b) => b.jenis === "LPB"),
      punyaPasca: l.bagian.some((b) => b.jenis === "PASCA"),
      punyaEis: Boolean(l.eis),
      total: {
        pelanggan: grand?.pelanggan ?? null,
        daya: grand?.daya ?? null,
        kwh,
        jumlah,
        rpPerKwh: jumlah && kwh ? jumlah / kwh : null,
      },
      kumulatif: grand2
        ? { jumlahYtd: grand2.jumlahYtd ?? null, kwhYtd: grand2.kwhYtd ?? null }
        : null,
    };
  });

  return NextResponse.json({ laporans: hasil });
}

interface SimpanBody {
  groups?: ParsedGroup[];
  replace?: boolean;
}

function sanit(n: unknown): number | undefined {
  const v = Number(n);
  return isFinite(v) ? v : undefined;
}

/** POST simpan hasil parse (dari preview). Admin maupun ULP yang sudah login. */
export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu untuk mengunggah laporan." }, { status: 401 });
  }
  const pengunggah = await db.user.findUnique({ where: { id: sesi.userId } });
  let body: SimpanBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  const groups = body.groups ?? [];
  if (groups.length === 0) {
    return NextResponse.json({ error: "Tidak ada data laporan untuk disimpan." }, { status: 400 });
  }

  const konflik: { bulan: number; tahun: number; unit: string }[] = [];
  for (const g of groups) {
    const ada = await db.laporan.findFirst({
      where: { tahun: g.tahun, bulan: g.bulan, unit: g.unit },
    });
    if (ada) konflik.push({ bulan: g.bulan, tahun: g.tahun, unit: g.unit });
  }
  if (konflik.length > 0 && !body.replace) {
    return NextResponse.json({ error: "Periode sudah ada.", konflik }, { status: 409 });
  }

  const tersimpan: { id: string; bulan: number; tahun: number; unit: string }[] = [];
  for (const g of groups) {
    await db.$transaction(async (tx) => {
      // Simpan EIS lama bila ada: saat menimpa laporan dengan file AP2T tanpa
      // EIS baru, EIS yang sudah dilampirkan sebelumnya TIDAK ikut hilang.
      const lama = await tx.laporan.findFirst({
        where: { tahun: g.tahun, bulan: g.bulan, unit: g.unit },
        include: { eis: { include: { baris: true } } },
      });
      const eisLama = lama?.eis ?? null;
      await tx.laporan.deleteMany({ where: { tahun: g.tahun, bulan: g.bulan, unit: g.unit } });
      const laporan = await tx.laporan.create({
        data: {
          bulan: Math.round(g.bulan),
          tahun: Math.round(g.tahun),
          unit: g.unit || "-",
          uid: g.uid || "-",
          pembukuan: g.pembukuan ?? null,
          status: g.status ?? null,
          oleh: pengunggah?.nama ?? null,
          bagian: {
            create: g.bagian.slice(0, 12).map((b) => ({
              jenis: b.jenis,
              tipe: b.tipe,
              sumber: b.sumber,
              baris: {
                create: b.baris.slice(0, 500).map((r) => ({
                  label: r.label,
                  kategori: r.kategori,
                  jenisBaris: r.jenisBaris,
                  urutan: r.urutan,
                  pelanggan: sanit(r.pelanggan),
                  daya: sanit(r.daya),
                  kwh: sanit(r.kwh),
                  kwhLwbp: sanit(r.kwhLwbp),
                  kwhWbp: sanit(r.kwhWbp),
                  kvarh: sanit(r.kvarh),
                  biayaBeban: sanit(r.biayaBeban),
                  biayaKwh: sanit(r.biayaKwh),
                  biayaKvarh: sanit(r.biayaKvarh),
                  ttlb: sanit(r.ttlb),
                  jumlah: sanit(r.jumlah),
                  vaPerPel: sanit(r.vaPerPel),
                  kwhPerPel: sanit(r.kwhPerPel),
                  rpPerKwh: sanit(r.rpPerKwh),
                  jamNyala: sanit(r.jamNyala),
                  kwhYtd: sanit(r.kwhYtd),
                  kvarhYtd: sanit(r.kvarhYtd),
                  bebanYtd: sanit(r.bebanYtd),
                  kwhBiayaYtd: sanit(r.kwhBiayaYtd),
                  kvarhBiayaYtd: sanit(r.kvarhBiayaYtd),
                  ttlbYtd: sanit(r.ttlbYtd),
                  jumlahYtd: sanit(r.jumlahYtd),
                  rpPerKwhYtd: sanit(r.rpPerKwhYtd),
                })),
              },
            })),
          },
          // EIS yang dipakai: file EIS baru bila ada, kalau tidak EIS lama dipertahankan.
          ...(g.eis || eisLama
            ? {
                eis: {
                  create: (() => {
                    const e = g.eis ?? {
                      namaFile: eisLama!.namaFile,
                      ...(eisLama as unknown as Record<string, number | undefined>),
                      baris: eisLama!.baris as unknown as import("@/lib/types").EisBarisParsed[],
                    };
                    return {
                      namaFile: e.namaFile,
                      iii07NormalPlg: sanit(e.iii07NormalPlg),
                      iii07NormalTot: sanit(e.iii07NormalTot),
                      subTotal1Plg: sanit(e.subTotal1Plg),
                      subTotal1Kwh: sanit(e.subTotal1Kwh),
                      subTotal1Tot: sanit(e.subTotal1Tot),
                      subTotal2Plg: sanit(e.subTotal2Plg),
                      subTotal2Kwh: sanit(e.subTotal2Kwh),
                      subTotal2Tot: sanit(e.subTotal2Tot),
                      nettoPlg: sanit(e.nettoPlg),
                      nettoKwh: sanit(e.nettoKwh),
                      nettoTot: sanit(e.nettoTot),
                      iii09Hal1Plg: sanit(e.iii09Hal1Plg),
                      iii09Hal1Kwh: sanit(e.iii09Hal1Kwh),
                      iii09Hal1Beban: sanit(e.iii09Hal1Beban),
                      iii09Hal1KwhRp: sanit(e.iii09Hal1KwhRp),
                      iii09Hal1KvarhRp: sanit(e.iii09Hal1KvarhRp),
                      iii09Hal1Tot: sanit(e.iii09Hal1Tot),
                      selisihPlg: sanit(e.selisihPlg),
                      selisihKwh: sanit(e.selisihKwh),
                      selisihTot: sanit(e.selisihTot),
                      ytdLaluPlg: sanit(e.ytdLaluPlg),
                      ytdLaluKwh: sanit(e.ytdLaluKwh),
                      ytdLaluTot: sanit(e.ytdLaluTot),
                      ytdIniPlg: sanit(e.ytdIniPlg),
                      ytdIniKwh: sanit(e.ytdIniKwh),
                      ytdIniTot: sanit(e.ytdIniTot),
                      penerimaanRealKwh: sanit(e.penerimaanRealKwh),
                      penerimaanRealTot: sanit(e.penerimaanRealTot),
                      saldoDiMukaTot: sanit(e.saldoDiMukaTot),
                      lpbSkdirTot: sanit(e.lpbSkdirTot),
                      tokenPpobTot: sanit(e.tokenPpobTot),
                      baris: {
                        create: e.baris.slice(0, 300).map((r) => ({
                          nomor: Math.round(Number(r.nomor) || 0),
                          keterangan: r.keterangan,
                          seksi: r.seksi,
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
                    };
                  })(),
                },
              }
            : {}),
        },
      });
      tersimpan.push({ id: laporan.id, bulan: laporan.bulan, tahun: laporan.tahun, unit: laporan.unit });
    });
  }

  return NextResponse.json({ ok: true, tersimpan, konflikDitimpa: konflik });
}
