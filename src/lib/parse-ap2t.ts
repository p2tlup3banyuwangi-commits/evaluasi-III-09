// Parser Excel TUL III-09 AP2T "Laporan Penjualan Tenaga Listrik Versi Pusat"
// Mendukung:
//  - Laporan 1 (mutlak): kolom 1..12 (penomoran "4=5+6")
//  - Laporan 2 (rata-rata & kumulatif): kolom 13..24 (penomoran "13 = 3 : 2")
//  - Bagian LPB / PASCA(NORMAL) / TOTAL — TOTAL = LPB + PASCA
//  - File EIS TUL III-07 (rekonsiliasi & catatan LPB)
import * as XLSX from "xlsx";
import {
  BagianAp2t,
  BarisAp2t,
  EisBarisParsed,
  EisParsed,
  EisLepas,
  JenisBagian,
  ParsedGroup,
  TipeLap,
} from "./types";

const NAMA_BULAN_MAP: Record<string, number> = {
  JANUARI: 1, FEBRUARI: 2, MARET: 3, APRIL: 4, MEI: 5, JUNI: 6,
  JULI: 7, AGUSTUS: 8, SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DESEMBER: 12,
};

const KATEGORI_NAMA: Record<string, string> = {
  S: "Sosial", R: "Rumah Tangga", B: "Bisnis", I: "Industri",
  P: "Pemerintah", T: "Tegangan Menengah", C: "Cinde", L: "Layanan Khusus",
};
export { KATEGORI_NAMA };

function norm(v: unknown): string {
  return String(v ?? "").replace(/\s+/g, " ").trim();
}
function padat(v: unknown): string {
  return String(v ?? "").replace(/\s+/g, "").toUpperCase();
}

/** Angka bisa number asli atau teks berformat "1,234.5" / "1.234,5" */
function num(v: unknown): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  if (typeof v === "number") return isFinite(v) ? v : undefined;
  let s = String(v).replace(/\s|Rp/gi, "");
  if (!/[\d]/.test(s)) return undefined;
  const adaTitik = s.includes(".");
  const adaKoma = s.includes(",");
  if (adaTitik && adaKoma) s = s.replace(/,/g, ""); // "1,234.5" -> ribuan koma
  else if (adaKoma && !adaTitik) {
    if (/^-?\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, ""); // ribuan
    else s = s.replace(",", "."); // desimal
  }
  const n = parseFloat(s);
  return isFinite(n) ? n : undefined;
}

function ambilSheetTerbesar(wb: XLSX.WorkBook): XLSX.WorkSheet {
  let best = wb.Sheets[wb.SheetNames[0]];
  let bestN = -1;
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const n = (ws["!ref"] || "").length;
    if (n > bestN) { bestN = n; best = ws; }
  }
  return best;
}

// ---------------- Parser AP2T (Laporan 1 / 2) ----------------

const LAP1_KOLOM: Record<string, keyof BarisAp2t> = {
  "1": "label", "2": "pelanggan", "3": "daya", "4=5+6": "kwh",
  "5": "kwhLwbp", "6": "kwhWbp", "7": "kvarh", "8": "biayaBeban",
  "9": "biayaKwh", "10": "biayaKvarh", "11": "ttlb", "12": "jumlah",
};
const LAP2_KOLOM: Record<string, keyof BarisAp2t> = {
  "1": "label", "13": "vaPerPel", "14": "kwhPerPel", "15": "rpPerKwh",
  "16": "jamNyala", "17": "kwhYtd", "18": "kvarhYtd", "19": "bebanYtd",
  "20": "kwhBiayaYtd", "21": "kvarhBiayaYtd", "22": "ttlbYtd",
  "23": "jumlahYtd", "24": "rpPerKwhYtd",
};

interface MetaAp2t {
  jenis: JenisBagian | null;
  tipe: TipeLap | null;
  bulan: number | null;
  tahun: number | null;
  unit: string | null;
  uid: string | null;
  pembukuan: string | null;
  status: string | null;
}

function deteksiMeta(rows: unknown[][]): MetaAp2t {
  const meta: MetaAp2t = {
    jenis: null, tipe: null, bulan: null, tahun: null,
    unit: null, uid: null, pembukuan: null, status: null,
  };
  for (const row of rows.slice(0, 20)) {
    for (const cell of row) {
      const t = norm(cell);
      if (!t) continue;
      const up = t.toUpperCase();
      if (/LAPORAN PENJUALAN TENAGA LISTRIK/.test(up)) {
        if (/LPB/.test(up)) meta.jenis = "LPB";
        else if (/TOTAL/.test(up)) meta.jenis = "TOTAL";
        else if (/NORMAL|PASCA/.test(up)) meta.jenis = "PASCA";
      }
      if (/^BULAN\s*:/.test(up)) {
        const m = up.match(/BULAN\s*:?\s*([A-Z]+)\s+(\d{4})/);
        if (m && NAMA_BULAN_MAP[m[1]]) {
          meta.bulan = NAMA_BULAN_MAP[m[1]];
          meta.tahun = Number(m[2]);
        }
      }
      if (/^UID\s+/.test(up)) meta.uid = t.replace(/^UID\s+/i, "");
      if (/^UP3\s+/.test(up)) meta.unit = t.replace(/^UP3\s+/i, "UP3 ");
      if (/^PEMBUKUAN\s*:/.test(up)) meta.pembukuan = t.split(":")[1]?.trim() ?? null;
      if (/^STATUS\s*:/.test(up)) meta.status = t.split(":")[1]?.trim() ?? null;
    }
  }
  return meta;
}

function cariBarisNomor(rows: unknown[][]): { idx: number; tipe: TipeLap; colMap: Record<number, keyof BarisAp2t> } | null {
  for (let i = 0; i < rows.length; i++) {
    const cells = (rows[i] || []).map((c) => padat(c));
    const isLap1 = cells.some((c) => /^4=5\+6$/.test(c));
    const isLap2 = cells.some((c) => /^13=3:2$/.test(c));
    if (!isLap1 && !isLap2) continue;
    const sumber = isLap1 ? LAP1_KOLOM : LAP2_KOLOM;
    const colMap: Record<number, keyof BarisAp2t> = {};
    cells.forEach((c, col) => {
      for (const [k, field] of Object.entries(sumber)) {
        if (k === "1") { if (c === "1") colMap[col] = field; continue; }
        if (c.startsWith(k)) colMap[col] = field;
      }
    });
    if (Object.keys(colMap).length < 5) continue;
    return { idx: i, tipe: isLap1 ? "LAP1" : "LAP2", colMap };
  }
  return null;
}

function klasifikasi(label: string): { jenisBaris: "detail" | "subtotal" | "total"; kategori: string | null } | null {
  const up = label.toUpperCase();
  if (/^JUMLAH$/.test(up)) return { jenisBaris: "total", kategori: null };
  const m = up.match(/^JUMLAH\s+([A-Z])$/);
  if (m) return { jenisBaris: "subtotal", kategori: m[1] };
  const g = up.match(/^([SRBIP])\.\s*\d/);
  if (g) return { jenisBaris: "detail", kategori: g[1] };
  const tcl = up.match(/^([TCL])\s*\//);
  if (tcl) return { jenisBaris: "detail", kategori: tcl[1] };
  return null;
}

function parseAp2tBagian(
  rows: unknown[][],
  nomor: { idx: number; tipe: TipeLap; colMap: Record<number, keyof BarisAp2t> },
): BarisAp2t[] {
  const out: BarisAp2t[] = [];
  const labelCol = Object.entries(nomor.colMap).find(([, f]) => f === "label")?.[0] ?? 1;
  for (let i = nomor.idx + 1; i < rows.length; i++) {
    const row = rows[i] || [];
    const labelRaw = norm(row[labelCol]);
    if (!labelRaw) continue;
    if (/^KETERANGAN/i.test(labelRaw)) break;
    // Sub-baris II / III (rincian pembelian, nilainya sudah masuk baris utama)
    if (/^(I|II|III|IV|V)$/i.test(labelRaw)) continue;
    const kl = klasifikasi(labelRaw);
    if (!kl) continue;
    const baris: BarisAp2t = {
      label: labelRaw,
      kategori: kl.kategori,
      jenisBaris: kl.jenisBaris,
      urutan: out.length,
    };
    for (const [colStr, field] of Object.entries(nomor.colMap)) {
      if (field === "label") continue;
      const v = num(row[Number(colStr)]);
      if (v !== undefined) (baris as Record<string, unknown>)[field] = v;
    }
    out.push(baris);
    if (kl.jenisBaris === "total") break; // grand JUMLAH = akhir tabel
  }
  return out;
}

export function parseAp2tFile(name: string, buffer: Buffer):
  { ok: true; meta: MetaAp2t; tipe: TipeLap; baris: BarisAp2t[] } | { ok: false; alasan: string } {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const ws = ambilSheetTerbesar(wb);
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null });
  const meta = deteksiMeta(rows);
  if (!meta.jenis) return { ok: false, alasan: "Judul laporan (LPB/NORMAL/TOTAL) tidak ditemukan" };
  const nomor = cariBarisNomor(rows);
  if (!nomor) return { ok: false, alasan: "Baris penomoran kolom (4=5+6 / 13=3:2) tidak ditemukan" };
  meta.tipe = nomor.tipe;
  const baris = parseAp2tBagian(rows, nomor);
  if (baris.length === 0) return { ok: false, alasan: "Tidak ada baris golongan terbaca" };
  return { ok: true, meta, tipe: nomor.tipe, baris };
}

// ---------------- Sintesis TOTAL = LPB + PASCA ----------------

const FIELD_LAP1: (keyof BarisAp2t)[] = [
  "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh",
  "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah",
];
const FIELD_LAP2_TAMBAH: (keyof BarisAp2t)[] = [
  "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd",
];

function gabung(lpb: BarisAp2t[], pasca: BarisAp2t[], fields: (keyof BarisAp2t)[]): BarisAp2t[] {
  const byLabel = new Map<string, BarisAp2t>();
  const urutanRef = new Map<string, { jenisBaris: string; kategori: string | null }>();
  for (const src of [lpb, pasca]) {
    for (const b of src) {
      const key = b.label.toUpperCase();
      if (!byLabel.has(key)) {
        byLabel.set(key, {
          label: b.label, kategori: b.kategori,
          jenisBaris: b.jenisBaris as BarisAp2t["jenisBaris"], urutan: b.urutan,
        });
        urutanRef.set(key, { jenisBaris: b.jenisBaris, kategori: b.kategori });
      }
      const target = byLabel.get(key)!;
      for (const f of fields) {
        const v = (b[f] as number | undefined) ?? 0;
        (target as Record<string, unknown>)[f] = ((target[f] as number | undefined) ?? 0) + v;
      }
    }
  }
  return [...byLabel.values()].sort((a, b) => a.urutan - b.urutan);
}

function hitungRasioLap2(target: BarisAp2t) {
  const p = target.pelanggan ?? 0;
  const d = target.daya ?? 0;
  const k = target.kwh ?? 0;
  const j = target.jumlah ?? 0;
  const kY = target.kwhYtd ?? 0;
  const jY = target.jumlahYtd ?? 0;
  if (p > 0) {
    target.vaPerPel = d / p;
    target.kwhPerPel = k / p;
  }
  if (k > 0) target.rpPerKwh = j / k;
  if (d > 0) target.jamNyala = k / (d / 1000);
  if (kY > 0) target.rpPerKwhYtd = jY / kY;
}

function sintesisTotal(group: ParsedGroup, warnings: string[]) {
  for (const tipe of ["LAP1", "LAP2"] as TipeLap[]) {
    const ada = group.bagian.filter((b) => b.tipe === tipe);
    if (ada.some((b) => b.jenis === "TOTAL")) continue;
    const lpb = ada.find((b) => b.jenis === "LPB");
    const pasca = ada.find((b) => b.jenis === "PASCA");
    if (!lpb && !pasca) continue;
    let baris: BarisAp2t[];
    if (lpb && pasca) {
      baris = tipe === "LAP1"
        ? gabung(lpb.baris, pasca.baris, FIELD_LAP1)
        : gabung(lpb.baris, pasca.baris, FIELD_LAP2_TAMBAH);
      if (tipe === "LAP2") {
        const lap1Total = group.bagian.find((b) => b.tipe === "LAP1" && b.jenis === "TOTAL");
        if (lap1Total) {
          const byLabel = new Map(lap1Total.baris.map((b) => [b.label.toUpperCase(), b]));
          for (const b of baris) {
            const ref = byLabel.get(b.label.toUpperCase());
            if (ref) hitungRasioLap2({ ...ref, ...b } as BarisAp2t);
          }
        }
      }
      warnings.push(
        `TOTAL ${tipe} tidak diunggah — dihitung otomatis sebagai LPB + PASCA.`,
      );
    } else {
      const satu = lpb ?? pasca;
      baris = satu!.baris.map((b) => ({ ...b }));
      warnings.push(
        `Hanya file ${satu!.jenis} yang diunggah untuk ${tipe}; TOTAL mengikuti ${satu!.jenis}.`,
      );
    }
    group.bagian.push({ jenis: "TOTAL", tipe, sumber: "hitung", baris });
  }
}

// ---------------- Parser EIS TUL III-07 ----------------

function parseEisFile(name: string, buffer: Buffer): { ok: true; eis: EisParsed } | { ok: false; alasan: string } {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const ws = ambilSheetTerbesar(wb);
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null });
  if (!rows.length) return { ok: false, alasan: "Sheet kosong" };
  const header = (rows[0] || []).map((c) => padat(c).replace(/\./g, ""));
  const idxOf = (nama: string) => header.findIndex((h) => h === nama);
  const keteranganCol = idxOf("KETERANGAN");
  if (keteranganCol < 0) return { ok: false, alasan: "Kolom KETERANGAN tidak ditemukan" };
  const col = {
    nomor: idxOf("NOMOR"), jmlPlg: idxOf("JMLPLG"), jmlDaya: idxOf("JMLDAYA"),
    jmlKwh: idxOf("JMLKWH"), kelBkvarh: idxOf("KELBKVARH"), rpBeban: idxOf("RPBEBAN"),
    rpKwh: idxOf("RPKWH"), rpKvarh: idxOf("RPKVARH"), rpPtl: idxOf("RPPTL"),
  };

  const eis: EisParsed = { namaFile: name, baris: [] };
  let seksi = "PENETAPAN";
  const setValue = (baris: EisBarisParsed) => {
    const ket = baris.keterangan.toUpperCase();
    const tot = baris.rpPtl ?? baris.rpKwh;
    if (/^TUL III-07 \(11\)/.test(ket)) {
      eis.iii07NormalPlg = baris.jmlPlg ?? 0;
      eis.iii07NormalTot = tot ?? 0;
    } else if (/SUB TOTAL 1/.test(ket)) {
      eis.subTotal1Plg = baris.jmlPlg ?? 0;
      eis.subTotal1Kwh = baris.jmlKwh ?? 0;
      eis.subTotal1Tot = tot ?? 0;
    } else if (/SUB TOTAL 2/.test(ket)) {
      eis.subTotal2Plg = baris.jmlPlg ?? 0;
      eis.subTotal2Kwh = baris.jmlKwh ?? 0;
      eis.subTotal2Tot = tot ?? 0;
    } else if (/RUMUS/.test(ket)) {
      eis.nettoPlg = baris.jmlPlg ?? 0;
      eis.nettoKwh = baris.jmlKwh ?? 0;
      eis.nettoTot = tot ?? 0;
    } else if (/TUL III-09 \(HAL 1\)/.test(ket)) {
      eis.iii09Hal1Plg = baris.jmlPlg ?? 0;
      eis.iii09Hal1Kwh = baris.jmlKwh ?? 0;
      eis.iii09Hal1Beban = baris.rpBeban ?? 0;
      eis.iii09Hal1KwhRp = baris.rpKwh ?? 0;
      eis.iii09Hal1KvarhRp = baris.rpKvarh ?? 0;
      eis.iii09Hal1Tot = baris.rpPtl ?? 0;
    } else if (/^SELISIH$/.test(ket)) {
      eis.selisihPlg = baris.jmlPlg ?? 0;
      eis.selisihKwh = baris.jmlKwh ?? 0;
      eis.selisihTot = tot ?? 0;
    } else if (/TUL III-09 \(HAL 2 BLN LALU\)/.test(ket)) {
      eis.ytdLaluPlg = baris.jmlPlg ?? 0;
      eis.ytdLaluKwh = baris.jmlKwh ?? 0;
      eis.ytdLaluTot = tot ?? 0;
    } else if (/TUL III-09 \(HAL 2 BLN INI\)/.test(ket)) {
      eis.ytdIniPlg = baris.jmlPlg ?? 0;
      eis.ytdIniKwh = baris.jmlKwh ?? 0;
      eis.ytdIniTot = tot ?? 0;
    } else if (/TOTAL CATATAN LPB/.test(ket)) {
      eis.penerimaanRealKwh = baris.jmlKwh ?? 0;
      eis.penerimaanRealTot = tot ?? 0;
    } else if (/Saldo Penerimaan diMuka/i.test(baris.keterangan)) {
      eis.saldoDiMukaTot = tot ?? 0;
    } else if (/Laporan TUL III-09 SKDIR367/i.test(baris.keterangan)) {
      eis.lpbSkdirTot = tot ?? 0;
    } else if (/Pembelian Token PPOB/i.test(baris.keterangan)) {
      eis.tokenPpobTot = tot ?? 0;
    }
  };

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] || [];
    const ket = norm(row[keteranganCol]);
    if (!ket) continue;
    const up = ket.toUpperCase();
    if (/^PENAMBAHAN$/.test(up)) { seksi = "PENETAPAN"; continue; }
    if (/^PENGURANGAN$/.test(up)) { seksi = "PENGURANGAN"; continue; }
    if (/^CATATAN LPB/.test(up)) { seksi = "CATATAN_LPB"; continue; }
    const curSeksi = /SUB TOTAL|RUMUS|TUL III-09|SELISIH/i.test(up) ? "REKONSILIASI" : seksi;
    const baris: EisBarisParsed = { nomor: num(row[col.nomor]) ?? 0, keterangan: ket, seksi: curSeksi };
    const pasang: [number, keyof EisBarisParsed][] = [
      [col.jmlPlg, "jmlPlg"], [col.jmlDaya, "jmlDaya"], [col.jmlKwh, "jmlKwh"],
      [col.kelBkvarh, "kelBkvarh"], [col.rpBeban, "rpBeban"], [col.rpKwh, "rpKwh"],
      [col.rpKvarh, "rpKvarh"], [col.rpPtl, "rpPtl"],
    ];
    for (const [ci, f] of pasang) {
      if (ci < 0) continue;
      const v = num(row[ci]);
      if (v !== undefined) (baris as Record<string, unknown>)[f] = v;
    }
    eis.baris.push(baris);
    setValue(baris);
  }
  if (eis.baris.length === 0) return { ok: false, alasan: "Tidak ada baris data EIS terbaca" };
  return { ok: true, eis };
}

// ---------------- Grup per periode ----------------

/** Singkatan 3 huruf nama bulan Indonesia — mendeteksi periode dari NAMA FILE
 *  EIS seperti "nov.xls", "EIS OKT 2026.xlsx", "des.xls". */
const SINGKAT_BULAN: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MEI: 5, JUN: 6,
  JUL: 7, AGU: 8, AGT: 8, SEP: 9, OKT: 10, NOV: 11, DES: 12,
};

function bulanDariNamaFile(name: string): { bulan: number | null; tahun: number | null } {
  const up = name.toUpperCase();
  // 1) Nama lengkap + tahun: "EIS NOVEMBER 2026.xls"
  for (const [nm, no] of Object.entries(NAMA_BULAN_MAP)) {
    const re = new RegExp(`${nm}\\s+(\\d{4})`);
    const m = up.match(re);
    if (m) return { bulan: no, tahun: Number(m[1]) };
  }
  // 2) Nama lengkap tanpa tahun: "EIS NOVEMBER.xls"
  for (const [nm, no] of Object.entries(NAMA_BULAN_MAP)) {
    if (new RegExp(`\\b${nm}\\b`).test(up)) return { bulan: no, tahun: null };
  }
  // 3) Singkatan 3 huruf (tahun opsional): "nov.xls", "EIS OKT 2026"
  for (const [nm, no] of Object.entries(SINGKAT_BULAN)) {
    if (new RegExp(`\\b${nm}\\b`).test(up)) {
      const y = up.match(/\b(20\d{2})\b/);
      return { bulan: no, tahun: y ? Number(y[1]) : null };
    }
  }
  return { bulan: null, tahun: null };
}

/** Hasil parse: group laporan per periode + file EIS yang tidak mendapat
 *  pasangan AP2T dalam batch unggahan ini ("EIS lepas"). EIS lepas TIDAK
 *  ditolak — antarmuka menawarkan melampirkannya ke laporan yang sudah
 *  tersimpan di database untuk periode yang sama. */
export function parseFiles(files: {
  name: string;
  buffer: Buffer;
}[]): { groups: ParsedGroup[]; eisLepas: EisLepas[] } {
  const groups: ParsedGroup[] = [];
  const eisPending: EisParsed[] = [];
  const eisLepas: EisLepas[] = [];
  const warnings: string[] = [];

  for (const f of files) {
    let isEis = false;
    try {
      const wb = XLSX.read(f.buffer, { type: "buffer" });
      const ws = ambilSheetTerbesar(wb);
      const head = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null })[0] || [];
      const headStr = head.map((c) => padat(c)).join("|");
      isEis = headStr.includes("KETERANGAN") && headStr.includes("SUMBER_LAPORAN") && headStr.includes("JMLPLG");
    } catch {
      warnings.push(`File "${f.name}" gagal dibaca sebagai Excel.`);
      continue;
    }
    if (isEis) {
      const res = parseEisFile(f.name, f.buffer);
      if (res.ok) eisPending.push(res.eis);
      else warnings.push(`File EIS "${f.name}": ${res.alasan}`);
      continue;
    }
    const res = parseAp2tFile(f.name, f.buffer);
    if (!res.ok) {
      warnings.push(`File "${f.name}": ${res.alasan}`);
      continue;
    }
    const m = res.meta;
    if (!m.bulan || !m.tahun) {
      warnings.push(`File "${f.name}": periode bulan tidak terbaca dari isi file.`);
      continue;
    }
    const key = `${m.tahun}-${m.bulan}-${m.unit ?? "-"}`;
    let g = groups.find((x) => `${x.tahun}-${x.bulan}-${x.unit}` === key);
    if (!g) {
      g = {
        bulan: m.bulan, tahun: m.tahun,
        unit: m.unit ?? "-", uid: m.uid ?? "-", pembukuan: m.pembukuan ?? undefined,
        status: m.status ?? undefined, bagian: [], warnings: [], files: [],
      };
      groups.push(g);
    }
    g.bagian.push({ jenis: m.jenis!, tipe: res.tipe, sumber: "upload", baris: res.baris });
    g.files.push(f.name);
  }

  // Pasangkan file EIS dengan grup periode yang sama.
  // EIS tanpa pasangan TIDAK dibuang: masuk eisLepas agar tetap bisa
  // dilampirkan ke laporan periode sama yang sudah ada di database.
  for (const eis of eisPending) {
    const { bulan, tahun } = bulanDariNamaFile(eis.namaFile);
    let g: ParsedGroup | undefined;
    if (bulan !== null) {
      // Periode terbaca dari nama file: cari group bulan sama (tahun ikut bila ada).
      g = groups.find((x) => x.bulan === bulan && (tahun === null || x.tahun === tahun));
    } else if (groups.length === 1) {
      // Nama file tanpa periode + hanya satu group di batch: pasangkan ke situ.
      g = groups[0];
    }
    if (g) {
      if (!g.eis) {
        g.eis = eis;
      } else {
        warnings.push(`Ada lebih dari satu file EIS untuk periode ${g.bulan}/${g.tahun}; hanya yang pertama dipakai.`);
        eisLepas.push({ namaFile: eis.namaFile, bulan, tahun, alasan: "duplikat", eis });
      }
    } else {
      eisLepas.push({
        namaFile: eis.namaFile,
        bulan,
        tahun,
        alasan: bulan === null ? "nama-file-tanpa-periode" : "belum-ada-laporan-ap2t",
        eis,
      });
    }
  }

  for (const g of groups) {
    if (!g.bagian.some((b) => b.jenis === "LPB") || !g.bagian.some((b) => b.jenis === "PASCA")) {
      g.warnings.push("File LPB dan PASCA keduanya diunggah agar analisis prabayar vs pascabayar lengkap.");
    }
    sintesisTotal(g, g.warnings);
    const urut: Record<string, number> = { "LAP1-LPB": 0, "LAP1-PASCA": 1, "LAP1-TOTAL": 2, "LAP2-LPB": 3, "LAP2-PASCA": 4, "LAP2-TOTAL": 5 };
    g.bagian.sort((a, b) => (urut[`${a.tipe}-${a.jenis}`] ?? 99) - (urut[`${b.tipe}-${b.jenis}`] ?? 99));
    g.warnings = [...warnings, ...g.warnings];
  }
  return { groups, eisLepas };
}
