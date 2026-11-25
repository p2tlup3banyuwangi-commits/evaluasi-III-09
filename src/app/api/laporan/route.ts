import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";
import { ParsedGroup } from "@/lib/types";

/** GET daftar laporan (ringkas) untuk pilihan periode & tren */
export async function GET() {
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
          eis: g.eis
            ? {
                create: {
                  namaFile: g.eis.namaFile,
                  iii07NormalPlg: sanit(g.eis.iii07NormalPlg),
                  iii07NormalTot: sanit(g.eis.iii07NormalTot),
                  subTotal1Plg: sanit(g.eis.subTotal1Plg),
                  subTotal1Kwh: sanit(g.eis.subTotal1Kwh),
                  subTotal1Tot: sanit(g.eis.subTotal1Tot),
                  subTotal2Plg: sanit(g.eis.subTotal2Plg),
                  subTotal2Kwh: sanit(g.eis.subTotal2Kwh),
                  subTotal2Tot: sanit(g.eis.subTotal2Tot),
                  nettoPlg: sanit(g.eis.nettoPlg),
                  nettoKwh: sanit(g.eis.nettoKwh),
                  nettoTot: sanit(g.eis.nettoTot),
                  iii09Hal1Plg: sanit(g.eis.iii09Hal1Plg),
                  iii09Hal1Kwh: sanit(g.eis.iii09Hal1Kwh),
                  iii09Hal1Beban: sanit(g.eis.iii09Hal1Beban),
                  iii09Hal1KwhRp: sanit(g.eis.iii09Hal1KwhRp),
                  iii09Hal1KvarhRp: sanit(g.eis.iii09Hal1KvarhRp),
                  iii09Hal1Tot: sanit(g.eis.iii09Hal1Tot),
                  selisihPlg: sanit(g.eis.selisihPlg),
                  selisihKwh: sanit(g.eis.selisihKwh),
                  selisihTot: sanit(g.eis.selisihTot),
                  ytdLaluPlg: sanit(g.eis.ytdLaluPlg),
                  ytdLaluKwh: sanit(g.eis.ytdLaluKwh),
                  ytdLaluTot: sanit(g.eis.ytdLaluTot),
                  ytdIniPlg: sanit(g.eis.ytdIniPlg),
                  ytdIniKwh: sanit(g.eis.ytdIniKwh),
                  ytdIniTot: sanit(g.eis.ytdIniTot),
                  penerimaanRealKwh: sanit(g.eis.penerimaanRealKwh),
                  penerimaanRealTot: sanit(g.eis.penerimaanRealTot),
                  saldoDiMukaTot: sanit(g.eis.saldoDiMukaTot),
                  lpbSkdirTot: sanit(g.eis.lpbSkdirTot),
                  tokenPpobTot: sanit(g.eis.tokenPpobTot),
                  baris: {
                    create: g.eis.baris.slice(0, 300).map((r) => ({
                      nomor: Math.round(r.nomor),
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
                },
              }
            : undefined,
        },
      });
      tersimpan.push({ id: laporan.id, bulan: laporan.bulan, tahun: laporan.tahun, unit: laporan.unit });
    });
  }

  return NextResponse.json({ ok: true, tersimpan, konflikDitimpa: konflik });
}
