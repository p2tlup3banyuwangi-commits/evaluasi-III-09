// Pengumpul data evaluasi dari database menjadi konteks ringkas untuk AI.
// Hanya angka agregat unit yang dikirim — tidak ada data pelanggan individual.
import { db } from "@/lib/db";
import { grandBaris, hitungValidasi, KATEGORI_NAMA } from "@/lib/evaluasi";
import { NAMA_BULAN } from "@/lib/format";

export interface UnitKonteks {
  unit: string;
  uid: string;
  status: string | null;
  pembukuan: string | null;
  oleh: string | null;
  punyaEis: boolean;
  validasiOk: boolean | null; // null = tidak ada file TOTAL untuk divalidasi
  total: { pelanggan: number; daya: number; kwh: number; jumlah: number; rpPerKwh: number | null };
  lpb: { jumlah: number; kwh: number } | null;
  pasca: { jumlah: number; kwh: number } | null;
  kategori: { kode: string; nama: string; jumlah: number; pelanggan: number; kwh: number }[];
  kumulatif: { jumlahYtd: number | null; kwhYtd: number | null; rpPerKwhYtd: number | null } | null;
  eis: {
    ytdIniTot: number | null;
    ytdLaluTot: number | null;
    selisihTot: number | null;
    penerimaanRealTot: number | null;
    saldoDiMukaTot: number | null;
    lpbSkdirTot: number | null;
  } | null;
}

export interface KonteksEvaluasi {
  bulan: number;
  tahun: number;
  periode: string;
  units: UnitKonteks[];
  targetBulan: number | null;
  targetYtd: number | null;
  tren: { periode: string; jumlah: number | null }[];
}

function grand(bagian: { tipe: string; jenis: string; baris: { jenisBaris: string }[] }[], tipe: string, jenis: string) {
  const b = bagian.find((x) => x.tipe === tipe && x.jenis === jenis);
  if (!b) return null;
  return grandBaris(b as never) ?? null;
}

/** Kumpulkan konteks evaluasi satu periode (default: periode laporan terbaru). Null bila tidak ada data. */
export async function kumpulkanKonteks(bulan?: number, tahun?: number): Promise<KonteksEvaluasi | null> {
  let periode: { bulan: number; tahun: number } | undefined;
  if (bulan && tahun) {
    periode = { bulan, tahun };
  } else {
    const terakhir = await db.laporan.findFirst({ orderBy: [{ tahun: "desc" }, { bulan: "desc" }] });
    if (!terakhir) return null;
    periode = { bulan: terakhir.bulan, tahun: terakhir.tahun };
  }

  const laporans = await db.laporan.findMany({
    where: { bulan: periode.bulan, tahun: periode.tahun },
    orderBy: { unit: "asc" },
    include: {
      bagian: { include: { baris: { where: { jenisBaris: { in: ["subtotal", "total"] } }, orderBy: { urutan: "asc" } } } },
      eis: {
        select: {
          ytdIniTot: true, ytdLaluTot: true, selisihTot: true,
          penerimaanRealTot: true, saldoDiMukaTot: true, lpbSkdirTot: true,
        },
      },
    },
  });
  if (laporans.length === 0) return null;

  const units: UnitKonteks[] = laporans.map((l) => {
    const gTotal = grand(l.bagian, "LAP1", "TOTAL");
    const gLpb = grand(l.bagian, "LAP1", "LPB");
    const gPasca = grand(l.bagian, "LAP1", "PASCA");
    const gTotal2 = grand(l.bagian, "LAP2", "TOTAL");
    const jumlah = gTotal?.jumlah ?? 0;
    const kwh = gTotal?.kwh ?? 0;
    const kategori = l.bagian
      .find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL")
      ?.baris.filter((b) => b.jenisBaris === "subtotal" && (b.jumlah ?? 0) > 0)
      .map((b) => ({
        kode: b.kategori ?? "-",
        nama: b.kategori ? KATEGORI_NAMA[b.kategori] ?? b.kategori : b.label,
        jumlah: b.jumlah ?? 0,
        pelanggan: b.pelanggan ?? 0,
        kwh: b.kwh ?? 0,
      }))
      .sort((a, b) => b.jumlah - a.jumlah) ?? [];
    const validasi = gTotal ? hitungValidasi(l.bagian as never) : null;
    const ytdJ = gTotal2?.jumlahYtd ?? null;
    const ytdK = gTotal2?.kwhYtd ?? null;
    return {
      unit: l.unit,
      uid: l.uid,
      status: l.status,
      pembukuan: l.pembukuan,
      oleh: l.oleh,
      punyaEis: Boolean(l.eis),
      validasiOk: validasi ? validasi.ok : null,
      total: {
        pelanggan: gTotal?.pelanggan ?? 0,
        daya: gTotal?.daya ?? 0,
        kwh,
        jumlah,
        rpPerKwh: jumlah > 0 && kwh > 0 ? jumlah / kwh : null,
      },
      lpb: gLpb ? { jumlah: gLpb.jumlah ?? 0, kwh: gLpb.kwh ?? 0 } : null,
      pasca: gPasca ? { jumlah: gPasca.jumlah ?? 0, kwh: gPasca.kwh ?? 0 } : null,
      kategori,
      kumulatif: gTotal2 ? { jumlahYtd: ytdJ, kwhYtd: ytdK, rpPerKwhYtd: ytdJ && ytdK ? ytdJ / ytdK : null } : null,
      eis: l.eis
        ? {
            ytdIniTot: l.eis.ytdIniTot ?? null,
            ytdLaluTot: l.eis.ytdLaluTot ?? null,
            selisihTot: l.eis.selisihTot ?? null,
            penerimaanRealTot: l.eis.penerimaanRealTot ?? null,
            saldoDiMukaTot: l.eis.saldoDiMukaTot ?? null,
            lpbSkdirTot: l.eis.lpbSkdirTot ?? null,
          }
        : null,
    };
  });

  const targets = await db.target.findMany({ where: { tahun: periode.tahun } });
  const targetBulan = targets.find((t) => t.bulan === periode.bulan)?.nilai ?? null;
  const targetYtd =
    targets.filter((t) => t.bulan <= periode.bulan).reduce((a, b) => a + b.nilai, 0) || null;

  // Tren pendapatan semua periode yang tersimpan (agregat semua unit)
  const semua = await db.laporan.findMany({
    orderBy: [{ tahun: "asc" }, { bulan: "asc" }],
    include: { bagian: { include: { baris: { where: { jenisBaris: "total" } } } } },
  });
  const petaTren = new Map<number, number>();
  for (const l of semua) {
    const g = grand(l.bagian, "LAP1", "TOTAL");
    const kunci = l.tahun * 12 + l.bulan;
    petaTren.set(kunci, (petaTren.get(kunci) ?? 0) + (g?.jumlah ?? 0));
  }
  const tren = [...petaTren.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([kunci, jumlah]) => {
      const b = kunci % 12 || 12;
      const t = Math.floor((kunci - 1) / 12);
      return { periode: `${NAMA_BULAN[b - 1]} ${t}`, jumlah };
    });

  return {
    bulan: periode.bulan,
    tahun: periode.tahun,
    periode: `${NAMA_BULAN[periode.bulan - 1]} ${periode.tahun}`,
    units,
    targetBulan,
    targetYtd,
    tren,
  };
}

const f0 = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 0 });
const f2 = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const rp = (n: number) => `Rp ${f0(n)}`;

/** Bangun blok teks konteks yang padat untuk dimasukkan ke prompt AI */
export function konteksKeTeks(k: KonteksEvaluasi): string {
  const baris: string[] = [];
  baris.push(`PERIODE: ${k.periode}`);
  const totJ = k.units.reduce((a, u) => a + u.total.jumlah, 0);
  const totK = k.units.reduce((a, u) => a + u.total.kwh, 0);
  const totP = k.units.reduce((a, u) => a + u.total.pelanggan, 0);
  baris.push(
    `TOTAL SEMUA UNIT: pelanggan ${f0(totP)}; pendapatan ${rp(totJ)}; kWh ${f2(totK)}; tarif efektif ${totK > 0 ? rp(totJ / totK) + "/kWh" : "-"}`
  );
  baris.push(
    `TARGET: bulan ${k.periode} = ${k.targetBulan !== null ? rp(k.targetBulan) : "belum diatur"}; kumulatif s/d bulan ini = ${k.targetYtd !== null ? rp(k.targetYtd) : "belum diatur"}${k.targetBulan && totJ > 0 ? `; capaian bulan ini ${(100 * totJ) / k.targetBulan > 0 ? f2((100 * totJ) / k.targetBulan) : "-"}%` : ""}`
  );

  for (const u of k.units) {
    baris.push(``);
    baris.push(`UNIT: ${u.unit} (UID ${u.uid}) — status ${u.status ?? "-"}, pembukuan ${u.pembukuan ?? "-"}, diunggah oleh ${u.oleh ?? "-"}`);
    baris.push(
      `  TOTAL BULAN INI: pelanggan ${f0(u.total.pelanggan)}; daya ${f0(u.total.daya)} VA; kWh ${f2(u.total.kwh)}; pendapatan ${rp(u.total.jumlah)}; tarif efektif ${u.total.rpPerKwh ? rp(u.total.rpPerKwh) + "/kWh" : "-"}`
    );
    if (u.lpb && u.total.jumlah > 0) {
      baris.push(`  PRABAYAR (LPB): ${rp(u.lpb.jumlah)} (${f2((100 * u.lpb.jumlah) / u.total.jumlah)}%); kWh ${f2(u.lpb.kwh)}`);
    }
    if (u.pasca && u.total.jumlah > 0) {
      baris.push(`  PASCABAYAR: ${rp(u.pasca.jumlah)} (${f2((100 * u.pasca.jumlah) / u.total.jumlah)}%); kWh ${f2(u.pasca.kwh)}`);
    }
    if (u.kategori.length > 0) {
      const isi = u.kategori
        .map((c) => `${c.nama} ${rp(c.jumlah)} (${u.total.jumlah > 0 ? f2((100 * c.jumlah) / u.total.jumlah) : "0"}%, ${f0(c.pelanggan)} plg, ${f2(c.kwh)} kWh)`)
        .join("; ");
      baris.push(`  KOMPOSISI GOLONGAN: ${isi}`);
    }
    if (u.kumulatif && u.kumulatif.jumlahYtd !== null) {
      baris.push(
        `  KUMULATIF s/d ${k.periode}: ${rp(u.kumulatif.jumlahYtd)}; kWh ${u.kumulatif.kwhYtd !== null ? f2(u.kumulatif.kwhYtd) : "-"}; tarif efektif YTD ${u.kumulatif.rpPerKwhYtd ? rp(u.kumulatif.rpPerKwhYtd) + "/kWh" : "-"}`
      );
      if (k.targetYtd) {
        baris.push(`  CAPAIAN TARGET KUMULATIF: ${f2((100 * u.kumulatif.jumlahYtd) / k.targetYtd)}%`);
      }
    }
    baris.push(`  VALIDASI TOTAL=LPB+PASCA: ${u.validasiOk === null ? "file TOTAL tidak ada" : u.validasiOk ? "LULUS" : "TIDAK LULUS — ada selisih"}`);
    if (u.eis) {
      const e = u.eis;
      if (e.ytdIniTot !== null && e.ytdLaluTot !== null) {
        const delta = e.ytdIniTot - e.ytdLaluTot;
        const tumbuh = e.ytdLaluTot > 0 ? (100 * delta) / e.ytdLaluTot : 0;
        baris.push(`  EIS: kumulatif s/d bulan ini ${rp(e.ytdIniTot)} vs s/d bulan lalu ${rp(e.ytdLaluTot)} (bertambah ${rp(delta)}, ${tumbuh >= 0 ? "+" : ""}${f2(tumbuh)}%)`);
      }
      if (e.selisihTot !== null) {
        baris.push(`  REKONSILIASI EIS vs TUL III-09: selisih ${rp(e.selisihTot)}`);
      }
      if (e.penerimaanRealTot !== null) baris.push(`  PENERIMAAN TOKEN REALISASI: ${rp(e.penerimaanRealTot)}`);
      if (e.saldoDiMukaTot !== null) baris.push(`  SALDO PENERIMAAN DI MUKA: ${rp(e.saldoDiMukaTot)}`);
      if (e.lpbSkdirTot !== null) baris.push(`  PENJUALAN LPB III-09 (SK/dir): ${rp(e.lpbSkdirTot)}`);
    }
  }

  if (k.tren.length > 0) {
    baris.push(``);
    baris.push(`TREN PENDAPATAN PER PERIODE (semua unit): ${k.tren.map((t) => `${t.periode}: ${t.jumlah !== null ? rp(t.jumlah) : "-"}`).join("; ")}`);
  }
  return baris.join("\n");
}
