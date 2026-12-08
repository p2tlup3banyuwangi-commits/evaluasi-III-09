// Klien server untuk SIMPEL-S (https://194.233.74.59) — aplikasi monitoring
// susut & energi listrik UP3 Banyuwangi. Portal ini masuk sebagai pengguna
// (user/password disimpan di env: SIMPEL_USER & SIMPEL_PASSWORD).
//
// URUTAN SINGKRON (wajib, sesuai alur situs SIMPEL-S):
//   1. LOGIN DULU  — setiap singkron dimulai dengan login ke /api/auth/login
//      untuk memastikan token masih sah. Sesi SIMPEL-S bisa tergugurkan kapan
//      saja (satu sesi aktif per pengguna — mis. pengguna ikut login di situs),
//      jadi token lama TIDAK dipercaya lebih dari 60 detik.
//   2. PILIH PERIODE SECARA MENDERTAIL — pembacaan data mengirim parameter
//      periode persis seperti bilah filter "evaluasi mendetail" di situs
//      SIMPEL-S (halaman Rekap/Trend/Neraca): month dua digit "01".."12",
//      month_start/month_end, year_start/year_end, type=realisasi,
//      organization_id unit, dan pilihan emin (Tanpa/Dengan Emin — portal
//      membaca keduanya). Endpoint yang dibaca:
//        /api/trend        : tren susut % per bulan (target vs realisasi + kumulatif)
//        /api/map-susut    : susut % per ULP
//        /api/rekap        : rekap per wilayah per bulan (salur, jual, susut kWh/%)
//        /api/neraca       : neraca energi per wilayah (beli, jual TT/TM/TR, P2TL)
// Semua angka dari SIMPEL-S berformat Indonesia ("35.304.293,54") dan diubah
// ke number di sini. Cache data 5 menit supaya dashboard/AI tidak menghajar
// server; kegagalan jaringan TIDAK pernah melempar error ke pemanggil.
import * as https from "node:https";

const SIMPEL_URL = (process.env.SIMPEL_URL || "https://194.233.74.59").replace(/\/+$/, "");
// Kredensial WAJIB dari env (SIMPEL_USER & SIMPEL_PASSWORD) — jangan ditulis di kode/repo.
const SIMPEL_USER = process.env.SIMPEL_USER || "";
const SIMPEL_PASSWORD = process.env.SIMPEL_PASSWORD || "";
const BATAS_WAKTU_MS = 20_000;
const UMUR_TOKEN_MS = 23 * 60 * 60 * 1000; // token SIMPEL berlaku 24 jam (teori)
const TTL_DATA_MS = 5 * 60 * 1000;
// Sesi tunggal per pengguna di SIMPEL-S: token lama bisa tak sah kapan saja.
// Token dianggap layak pakai paling lama 60 detik; selebihnya login ulang.
const UMUR_TOKEN_DIPERCAYA_MS = 60_000;
// organization_id unit dari respons login (UP3 Banyuwangi = 9) — ikut dikirim
// seperti bilah filter situs SIMPEL-S.
const ORGANIZATION_ID_DEFAULT = 9;

// Sertifikat host IP bukan milik domain publik — tidak divalidasi (data read-only).
const AGENT = new https.Agent({ rejectUnauthorized: false });

interface SesiToken {
  token: string;
  pada: number;
}

let sesi: SesiToken | null = null;
const cacheData = new Map<string, { pada: number; data: unknown }>();

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const f = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** Ubah teks angka format Indonesia "35.304.293,54" menjadi number (null bila bukan angka). */
export function angkaId(v: unknown): number | null {
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  const negatif = t.trimStart().startsWith("-");
  const murni = t.replace(/-/g, "").trim();
  if (!/^[0-9.,]+$/.test(murni)) return null;
  // Format id-ID: koma = desimal, titik = ribuan.
  const normal = murni.includes(",")
    ? murni.replace(/\./g, "").replace(",", ".")
    : murni.replace(/\./g, "");
  const n = Number(normal);
  if (!isFinite(n)) return null;
  return negatif ? -n : n;
}

function permintaan(
  jalur: string,
  opsi: { metode?: string; body?: string; token?: string | null } = {}
): Promise<{ status: number; teks: string }> {
  return new Promise((selesai, gagal) => {
    const url = new URL(SIMPEL_URL + jalur);
    const req = https.request(
      {
        hostname: url.hostname,
        port: Number(url.port) || 443,
        path: url.pathname + url.search,
        method: opsi.metode ?? "GET",
        agent: AGENT,
        timeout: BATAS_WAKTU_MS,
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...(opsi.body
            ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(opsi.body) }
            : {}),
          ...(opsi.token ? { Authorization: `Bearer ${opsi.token}` } : {}),
        },
      },
      (res) => {
        const potongan: Buffer[] = [];
        let ukuran = 0;
        res.on("data", (c: Buffer) => {
          ukuran += c.length;
          if (ukuran > 10 * 1024 * 1024) {
            req.destroy();
            gagal(new Error("Respons SIMPEL-S terlalu besar"));
            return;
          }
          potongan.push(c);
        });
        res.on("end", () =>
          selesai({ status: res.statusCode ?? 0, teks: Buffer.concat(potongan).toString("utf8") })
        );
      }
    );
    req.on("timeout", () => req.destroy(new Error("Waktu tunggu SIMPEL-S habis")));
    req.on("error", gagal);
    if (opsi.body) req.write(opsi.body);
    req.end();
  });
}

/** Login ke SIMPEL-S dan kembalikan JWT. Sesi di-cache (±23 jam) tetapi
 *  `paksaBaru` melewati cache — dipakai sebelum setiap singkron. */
async function masuk(paksaBaru = false): Promise<string | null> {
  if (!paksaBaru && sesi && Date.now() - sesi.pada < UMUR_TOKEN_MS) return sesi.token;
  if (!SIMPEL_USER || !SIMPEL_PASSWORD) return null; // env belum diisi
  try {
    const { status, teks } = await permintaan("/api/auth/login", {
      metode: "POST",
      body: JSON.stringify({ email: SIMPEL_USER, password: SIMPEL_PASSWORD }),
    });
    if (status !== 200) return null;
    const json = JSON.parse(teks) as {
      data?: { token?: unknown; user?: { organization_id?: unknown } };
    };
    const token = json?.data?.token;
    if (typeof token === "string" && token.length > 20) {
      sesi = { token, pada: Date.now() };
      const oid = json?.data?.user?.organization_id;
      if (typeof oid === "number" && oid > 0) orgId = oid;
      return token;
    }
    return null;
  } catch {
    return null;
  }
}

let orgId: number | null = ORGANIZATION_ID_DEFAULT;

/** Pastikan ada sesi login yang SAH sebelum singkron:
 *  token dipercaya maksimal 60 detik; selain itu selalu login ulang dulu. */
async function pastikanLogin(): Promise<string | null> {
  if (sesi && Date.now() - sesi.pada < UMUR_TOKEN_DIPERCAYA_MS) return sesi.token;
  return masuk(true);
}

/** Parameter periode LENGKAP persis seperti yang dikirim situs SIMPEL-S
 *  dari bilah filter "evaluasi mendetail" (halaman Rekap/Trend/Neraca):
 *  - month dua digit "01".."12" (format pilihan Bulan di situs)
 *  - month_start/month_end & year_start/year_end (rentang Kumulatif/TW)
 *  - type & type2 = realisasi, pilihan Tipe di situs (Realisasi/Target)
 *  - organization_id unit (UP3 Banyuwangi)
 *  - emin=false; portal membaca versi Dengan Emin DAN Tanpa Emin sekaligus. */
function paramPeriodeSitus(tahun: number, bulan: number): Record<string, string> {
  const mm = String(Math.min(Math.max(bulan, 1), 12)).padStart(2, "0");
  const t = String(tahun);
  const p: Record<string, string> = {
    type: "realisasi",
    month: mm,
    month_start: "1",
    month_end: "1",
    year: t,
    year_start: t,
    year_end: t,
    type2: "realisasi",
    month2: "1",
    month_start2: "1",
    month_end2: "1",
    year2: t,
    year_start2: t,
    year_end2: t,
    organization_id: String(orgId ?? ORGANIZATION_ID_DEFAULT),
    emin: "false",
  };
  return p;
}

/** GET endpoint SIMPEL-S dengan Bearer token; auto re-login sekali bila 401.
 *  Hasil di-cache 5 menit — kecuali `paksa` (tombol Perbarui/reload): cache
 *  dilewati dan selalu diambil langsung dari SIMPEL-S lalu cache diperbarui.
 *  Kembalikan isi `data` atau null bila gagal. */
async function ambil(
  jalur: string,
  params: Record<string, string | number> = {},
  paksa = false
): Promise<unknown> {
  const qs = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)])
  ).toString();
  const jalurPenuh = qs ? `${jalur}?${qs}` : jalur;
  if (!paksa) {
    const hit = cacheData.get(jalurPenuh);
    if (hit && Date.now() - hit.pada < TTL_DATA_MS) return hit.data;
  } else {
    // Reload paksa: buang cache lama periode ini supaya hasil baru yang dipakai.
    cacheData.delete(jalurPenuh);
  }

  let token = await masuk();
  if (!token) return null;

  for (let coba = 0; coba < 2; coba++) {
    try {
      const { status, teks } = await permintaan(jalurPenuh, { token });
      if (status === 401) {
        sesi = null;
        token = await masuk(true);
        if (!token) return null;
        continue;
      }
      if (status !== 200) return null;
      const json = JSON.parse(teks) as Record<string, unknown>;
      // Sebagian besar endpoint membungkus isi di kunci `data`, tetapi /api/trend
      // mengembalikan objek mentah ({bulan, kumulatif}). Terima kedua bentuk.
      const data = Object.prototype.hasOwnProperty.call(json, "data") ? json.data : json;
      if (data === null || data === undefined) return null;
      cacheData.set(jalurPenuh, { pada: Date.now(), data });
      if (cacheData.size > 40) {
        const tertua = [...cacheData.entries()].sort((a, b) => a[1].pada - b[1].pada)[0];
        if (tertua) cacheData.delete(tertua[0]);
      }
      return data;
    } catch {
      return null;
    }
  }
  return null;
}

// ---------- Bentuk data mentah dari SIMPEL-S ----------

interface BarisRekapMentah {
  bulan: string;
  wilayah: string;
  penerimaan?: string;
  penjualan_total?: string;
  pemakaian_sendiri_gi?: string;
  susut_kwh?: Record<string, string>;
  susut_persen?: Record<string, string>;
}

interface BarisNeracaMentah {
  tahun?: string;
  bulan?: string;
  wilayah?: string;
  kwh_beli?: string;
  jual_tt?: string;
  jual_tm?: string;
  jual_tr?: string;
  kirim_unit?: string;
  pemakaian_sendiri?: string;
  p2tl?: string;
}

interface TrenMentah {
  bulan?: { data?: { target?: string[]; realisasi?: string[] } };
  kumulatif?: { data?: { target?: string[]; realisasi?: string[] } };
}

// ---------- Bentuk data rapi untuk dashboard & AI ----------

export interface BarisRekap {
  bulan: number;
  wilayah: string;
  salur: number | null;
  jual: number | null;
  susutKwh: number | null;
  susutJtm: number | null;
  susutTrafo: number | null;
  susutJtr: number | null;
  susutSr: number | null;
  susutI2r: number | null;
  susutNonI2r: number | null;
  persen: number | null;
  persenJtm: number | null;
  persenTrafo: number | null;
  persenJtr: number | null;
  persenSr: number | null;
  persenI2r: number | null;
  persenNonI2r: number | null;
}

export interface BarisNeraca {
  wilayah: string;
  beli: number | null;
  jualTt: number | null;
  jualTm: number | null;
  jualTr: number | null;
  pemakaianSendiri: number | null;
  p2tl: number | null;
}

export interface RingkasanSimpel {
  dibacaPada: string;
  server: string;
  unit: string | null;
  tahun: number;
  bulan: number;
  namaBulan: string;
  /** Bulan terakhir (dalam tahun terpilih) yang sudah punya data di SIMPEL-S
   *  menurut tren — dipakai UI saat rekap bulan terpilih masih kosong. */
  bulanTerakhir: number | null;
  namaBulanTerakhir: string | null;
  rekap: BarisRekap[];
  rekapTanpaEmin: BarisRekap[];
  neraca: BarisNeraca[];
  tren: {
    target: (number | null)[];
    realisasi: (number | null)[];
    kumulatifTarget: (number | null)[];
    kumulatifRealisasi: (number | null)[];
  };
  susutPerUlp: { nama: string; realisasi: number | null; target: number | null }[];
}

function rapiRekap(mentah: BarisRekapMentah): BarisRekap {
  const k = mentah.susut_kwh ?? {};
  const p = mentah.susut_persen ?? {};
  return {
    bulan: Number(mentah.bulan) || 0,
    wilayah: String(mentah.wilayah ?? "-"),
    salur: angkaId(mentah.penerimaan),
    jual: angkaId(mentah.penjualan_total),
    susutKwh: angkaId(k.total),
    susutJtm: angkaId(k.jtm),
    susutTrafo: angkaId(k.trafo),
    susutJtr: angkaId(k.jtr),
    susutSr: angkaId(k.sr),
    susutI2r: angkaId(k.susut_i2r_kwh),
    susutNonI2r: angkaId(k.susut_non_i2r_kwh),
    persen: angkaId(p.total),
    persenJtm: angkaId(p.jtm),
    persenTrafo: angkaId(p.trafo),
    persenJtr: angkaId(p.jtr),
    persenSr: angkaId(p.sr),
    persenI2r: angkaId(p.susut_i2r_persen),
    persenNonI2r: angkaId(p.susut_non_i2r_persen),
  };
}

function rapiNeraca(mentah: BarisNeracaMentah): BarisNeraca {
  return {
    wilayah: String(mentah.wilayah ?? "-"),
    beli: angkaId(mentah.kwh_beli),
    jualTt: angkaId(mentah.jual_tt),
    jualTm: angkaId(mentah.jual_tm),
    jualTr: angkaId(mentah.jual_tr),
    pemakaianSendiri: angkaId(mentah.pemakaian_sendiri),
    p2tl: angkaId(mentah.p2tl),
  };
}

/** Susun ringkasan lengkap SIMPEL-S untuk dashboard.
 *  opsi.bulan & opsi.tahun: periode yang dipilih pengguna (1-12 & tahun).
 *  Bila tidak diberikan, dipakai bulan terakhir yang sudah ada datanya.
 *  null bila server tak terjangkau. */
export async function ringkasanSimpel(
  opsi?: { bulan?: number; tahun?: number; paksa?: boolean }
): Promise<RingkasanSimpel | null> {
  // paksa = true: abaikan cache data (dipakai tombol "Perbarui" pada dashboard)
  const paksa = opsi?.paksa === true;
  const tahunKini = new Date().getFullYear();
  const bulanPilihan =
    opsi?.bulan !== undefined && Number.isInteger(opsi.bulan) && opsi.bulan >= 1 && opsi.bulan <= 12
      ? opsi.bulan
      : null;
  const tahunPilihan =
    opsi?.tahun !== undefined && Number.isInteger(opsi.tahun) && opsi.tahun >= 2000 && opsi.tahun <= 2100
      ? opsi.tahun
      : null;

  // 1) LOGIN DULU sebelum singkron — wajib, sesi SIMPEL-S mudah tergugurkan.
  await pastikanLogin();

  // 2) Baca data dengan parameter periode seperti pilihan evaluasi mendetail di situs.
  //    SEMUA endpoint yang dibutuhkan bulan terpilih diambil sekaligus:
  //    tren (setahun), rekap (dengan & tanpa EMIN), neraca energi, susut per ULP.
  const bulanParam = bulanPilihan ?? new Date().getMonth() + 1;

  // Cari tahun & bulan terakhir yang sudah ada datanya lewat tren (1 panggilan).
  let tahun = tahunPilihan ?? tahunKini;
  let tren = (await ambil("/api/trend", paramPeriodeSitus(tahun, bulanParam), paksa)) as TrenMentah | null;
  if (!tren?.bulan?.data?.realisasi && tahunPilihan === null) {
    tahun = tahunKini - 1;
    tren = (await ambil("/api/trend", paramPeriodeSitus(tahun, bulanParam), paksa)) as TrenMentah | null;
    if (!tren?.bulan?.data?.realisasi) return null;
  }

  const real = tren?.bulan?.data?.realisasi ?? [];
  let bulan = 0;
  for (let i = real.length - 1; i >= 0; i--) {
    const n = angkaId(real[i]);
    if (n !== null && n > 0) {
      bulan = i + 1;
      break;
    }
  }
  // Bulan terakhir yang benar-benar berisi data (untuk info di UI bila bulan
  // terpilih belum ada datanya di SIMPEL-S, mis. N-1 sebelum input selesai).
  const bulanTerakhir = bulan > 0 ? bulan : null;
  if (bulanPilihan !== null) {
    // Periode terpilih pengguna selalu menang (rekap boleh kosong bila memang belum ada data)
    bulan = bulanPilihan;
  } else if (bulan === 0) {
    bulan = Math.min(new Date().getMonth() + 1, 12);
  }

  const [rekapData, neracaData, mapSusut] = await Promise.all([
    ambil("/api/rekap", paramPeriodeSitus(tahun, bulan), paksa) as Promise<
      { dengan_emin?: BarisRekapMentah[]; tanpa_emin?: BarisRekapMentah[] } | null
    >,
    ambil("/api/neraca", paramPeriodeSitus(tahun, bulan), paksa) as Promise<BarisNeracaMentah[] | null>,
    ambil("/api/map-susut", paramPeriodeSitus(tahun, bulan), paksa) as Promise<
      { name?: string; realisasi?: number; target?: number }[] | null
    >,
  ]);

  const cocokBulan = (b: BarisRekapMentah) =>
    b && b.wilayah && String(b.bulan) === String(bulan);
  // Neraca juga disaring ke bulan terpilih (baris SIMPEL-S membawa kolom bulan).
  const cocokNeraca = (b: BarisNeracaMentah) =>
    b && b.wilayah && (b.bulan === undefined || String(b.bulan) === String(bulan));

  // SIMPEL-S menyediakan dua versi rekap: dengan EMIN dan tanpa EMIN.
  // Tidak digabung — keduanya dipakai terpisah di dashboard & konteks AI.
  const rekap = (Array.isArray(rekapData?.dengan_emin) ? rekapData.dengan_emin : [])
    .filter(cocokBulan)
    .map(rapiRekap);
  const rekapTanpaEmin = (Array.isArray(rekapData?.tanpa_emin) ? rekapData.tanpa_emin : [])
    .filter(cocokBulan)
    .map(rapiRekap);
  const neraca = (Array.isArray(neracaData) ? neracaData : [])
    .filter(cocokNeraca)
    .map(rapiNeraca);

  const susutPerUlp = (Array.isArray(mapSusut) ? mapSusut : [])
    .filter((m) => m && m.name)
    .map((m) => ({
      nama: String(m.name),
      realisasi: typeof m.realisasi === "number" ? m.realisasi : angkaId(m.realisasi),
      target: typeof m.target === "number" ? m.target : angkaId(m.target),
    }));

  const trenPakai: TrenMentah = tren ?? {};
  const baca = trenPakai.bulan?.data ?? {};
  const kum = trenPakai.kumulatif?.data ?? {};

  return {
    dibacaPada: new Date().toISOString(),
    server: SIMPEL_URL,
    unit: "UP3 BANYUWANGI",
    tahun,
    bulan,
    namaBulan: NAMA_BULAN[bulan - 1] ?? "-",
    bulanTerakhir,
    namaBulanTerakhir: bulanTerakhir !== null ? NAMA_BULAN[bulanTerakhir - 1] ?? null : null,
    rekap,
    rekapTanpaEmin,
    neraca,
    tren: {
      target: (baca.target ?? []).map(angkaId),
      realisasi: (baca.realisasi ?? []).map(angkaId),
      kumulatifTarget: (kum.target ?? []).map(angkaId),
      kumulatifRealisasi: (kum.realisasi ?? []).map(angkaId),
    },
    susutPerUlp,
  };
}

/** Blok konteks teks SIMPEL-S untuk prompt Asisten AI ("" bila gagal — aman). */
export async function konteksSimpel(): Promise<string> {
  const r = await ringkasanSimpel();
  if (!r) return "";
  if (r.rekap.length === 0 && r.rekapTanpaEmin.length === 0) return "";

  const baris: string[] = [];
  baris.push(
    `SIMPEL-S (aplikasi monitoring susut PLN, ${r.server}) — dibaca REAL-TIME, periode ${r.namaBulan} ${r.tahun}:`
  );

  const tulisRekap = (label: string, daftar: BarisRekap[]) => {
    if (daftar.length === 0) return;
    baris.push(`[${label}]`);
    for (const b of daftar) {
      const potongan = [
        b.salur !== null ? `Salur ${f(b.salur)} kWh` : null,
        b.jual !== null ? `Jual ${f(b.jual)} kWh` : null,
        b.persen !== null ? `Susut ${f(b.persen)}%` : null,
        b.susutKwh !== null ? `(${f(b.susutKwh)} kWh)` : null,
        b.persenJtm !== null ? `JTM ${f(b.persenJtm)}%` : null,
        b.persenTrafo !== null ? `Trafo ${f(b.persenTrafo)}%` : null,
        b.persenJtr !== null ? `JTR ${f(b.persenJtr)}%` : null,
        b.persenSr !== null ? `SR ${f(b.persenSr)}%` : null,
        b.persenI2r !== null ? `I2R ${f(b.persenI2r)}%` : null,
      ].filter(Boolean);
      baris.push(`  ${b.wilayah}: ${potongan.join(" | ")}`);
    }
  };

  tulisRekap("REKAP SUSUT PER WILAYAH — DENGAN EMIN", r.rekap);
  tulisRekap("REKAP SUSUT PER WILAYAH — TANPA EMIN", r.rekapTanpaEmin);
  if (r.neraca.length > 0) {
    baris.push("[NERACA ENERGI PER WILAYAH]");
    for (const b of r.neraca) {
      const potongan = [
        b.beli !== null ? `Beli ${f(b.beli)}` : null,
        b.jualTm !== null ? `Jual TM ${f(b.jualTm)}` : null,
        b.jualTr !== null ? `Jual TR ${f(b.jualTr)}` : null,
        b.pemakaianSendiri !== null ? `Pemakaian sendiri ${f(b.pemakaianSendiri)}` : null,
        b.p2tl !== null ? `P2TL ${f(b.p2tl)}` : null,
      ].filter(Boolean);
      baris.push(`  ${b.wilayah}: ${potongan.join(" | ")} (kWh)`);
    }
  }
  if (r.tren.realisasi.some((n) => n !== null && n > 0)) {
    const chip = r.tren.realisasi
      .map((n, i) => (n !== null && n > 0 ? `${NAMA_BULAN[i].slice(0, 3)} ${f(n)}` : null))
      .filter(Boolean)
      .join(" | ");
    if (chip) baris.push(`[TREN SUSUT % BULANAN ${r.tahun} (Realisasi)] ${chip}`);
    const kumR = r.tren.kumulatifRealisasi[r.bulan - 1];
    const kumT = r.tren.kumulatifTarget[r.bulan - 1];
    if (kumR !== null && kumR !== undefined && kumR > 0) {
      baris.push(
        `[KUMULATIF s.d. ${r.namaBulan}] Realisasi ${f(kumR)}%${kumT !== null && kumT !== undefined ? ` vs Target ${f(kumT)}%` : ""}`
      );
    }
  }
  if (r.susutPerUlp.length > 0) {
    const chip = r.susutPerUlp
      .map((u) => `${u.nama} ${u.realisasi !== null ? f(u.realisasi) : "-"}%`)
      .join(" | ");
    baris.push(`[SUSUT PER ULP (setahun, map)] ${chip}`);
  }
  return baris.join("\n");
}
