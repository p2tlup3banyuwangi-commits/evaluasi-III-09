import * as XLSX from "xlsx";

export interface ParsedRow {
  golongan: string;
  jumlahPelanggan: number | null;
  lembarRekening: number | null;
  nilaiRekening: number;
  uangSusulan: number | null;
  keterangan?: string;
}

export interface ParseResult {
  rows: ParsedRow[];
  headers: string[];
  headerRowIndex: number;
  sheetName: string;
  sheetNames: string[];
  suggestedMonth: number;
  suggestedYear: number;
  totalNilai: number;
  warnings: string[];
}

const MONTHS_ID = [
  "januari", "februari", "maret", "april", "mei", "juni",
  "juli", "agustus", "september", "oktober", "november", "desember",
];

const MONTHS_ID_SHORT = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "ags", "sep", "okt", "nov", "des"];

function norm(v: unknown): string {
  return String(v ?? "").trim().toLowerCase();
}

function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return isFinite(v) ? v : null;
  const s = String(v)
    .replace(/rp\.?/gi, "")
    .replace(/(rp|miliar|juta|ribu)/gi, "")
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "") // titik ribuan
    .replace(",", "."); // koma desimal
  const n = Number(s);
  return isFinite(n) ? n : null;
}

interface ColMap {
  golonganCol: number | null;
  pelangganCol: number | null;
  lembarCol: number | null;
  nilaiCol: number | null;
  utsCol: number | null;
  ketCol: number | null;
}

function mapColumns(headerRow: unknown[]): ColMap {
  const m: ColMap = {
    golonganCol: null, pelangganCol: null, lembarCol: null,
    nilaiCol: null, utsCol: null, ketCol: null,
  };
  headerRow.forEach((cell, idx) => {
    const h = norm(cell);
    if (!h) return;
    if (m.utsCol === null && /(uts|susulan|p2tl)/.test(h)) m.utsCol = idx;
    else if (m.pelangganCol === null && /pelanggan/.test(h)) m.pelangganCol = idx;
    else if (m.lembarCol === null && /lembar/.test(h)) m.lembarCol = idx;
    else if (m.ketCol === null && /(keterangan|ket\b|catatan)/.test(h)) m.ketCol = idx;
    else if (m.golonganCol === null && /(golongan|gol|tarif|kelas|kode)/.test(h)) m.golonganCol = idx;
    else if (m.nilaiCol === null && /(nilai|rupiah|rp\b|jumlah)/.test(h) && !/pelanggan|lembar/.test(h)) m.nilaiCol = idx;
  });
  return m;
}

/** Skor baris header: makin banyak kata kunci TUL III-09, makin layak jadi header */
function scoreHeaderRow(row: unknown[]): number {
  let score = 0;
  row.forEach((cell) => {
    const h = norm(cell);
    if (!h) return;
    if (/golongan|gol\b/.test(h)) score += 3;
    if (/nilai|rekening/.test(h)) score += 3;
    if (/tarif|kelas/.test(h)) score += 2;
    if (/pelanggan/.test(h)) score += 2;
    if (/lembar/.test(h)) score += 2;
    if (/uts|susulan|p2tl/.test(h)) score += 3;
  });
  return score;
}

function detectPeriod(matrix: unknown[][], fallbackYear: number): { month: number; year: number } {
  let month = new Date().getMonth() + 1;
  let year = fallbackYear;
  for (const row of matrix) {
    for (const cell of row) {
      const s = String(cell ?? "").toLowerCase();
      if (!s || s.length > 120) continue;
      let mi = MONTHS_ID.findIndex((m) => s.includes(m));
      if (mi < 0) mi = MONTHS_ID_SHORT.findIndex((m) => s.includes(m));
      if (mi >= 0 && mi <= 11) month = mi + 1;
      const yMatch = s.match(/\b(20\d{2}|19\d{2})\b/);
      if (yMatch) year = Number(yMatch[1]);
      if (mi >= 0 && yMatch) return { month, year };
    }
  }
  return { month, year };
}

/**
 * Parser fleksibel untuk file Excel laporan TUL III-09.
 * Mendeteksi baris header berdasarkan kata kunci, memetakan kolom
 * (golongan, pelanggan, lembar, nilai rekening, UTS), dan mengembalikan baris data.
 */
export function parseIII09(buffer: Buffer, fileName: string): ParseResult {
  const warnings: string[] = [];
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetNames = wb.SheetNames;

  // Pilih sheet dengan jumlah sel terbanyak
  let bestSheet = sheetNames[0];
  let bestCount = -1;
  for (const name of sheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: true, defval: null });
    const count = rows.reduce((acc, r) => acc + (r.filter((c) => c !== null && String(c).trim() !== "").length || 0), 0);
    if (count > bestCount) { bestCount = count; bestSheet = name; }
  }
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[bestSheet], { header: 1, raw: true, defval: null });

  // Cari baris header pada 40 baris pertama
  let headerRowIndex = -1;
  let bestScore = 0;
  const scanLimit = Math.min(matrix.length, 40);
  for (let i = 0; i < scanLimit; i++) {
    const score = scoreHeaderRow(matrix[i] || []);
    if (score > bestScore) { bestScore = score; headerRowIndex = i; }
  }
  if (headerRowIndex < 0 || bestScore < 4) {
    headerRowIndex = headerRowIndex < 0 ? 0 : headerRowIndex;
    warnings.push("Baris header tidak terdeteksi jelas; parser memakai deteksi otomatis sederhana.");
  }

  const headerRow = matrix[headerRowIndex] || [];
  const cols = mapColumns(headerRow);
  const headers = headerRow.map((c) => String(c ?? "").trim()).filter(Boolean);

  if (cols.nilaiCol === null) {
    warnings.push("Kolom 'Nilai Rekening' tidak ditemukan di header; dipakai kolom angka terakhir sebagai nilai.");
  }

  const rows: ParsedRow[] = [];
  let totalNilai = 0;

  for (let i = headerRowIndex + 1; i < matrix.length; i++) {
    const row = matrix[i] || [];
    const textCells = row.filter((c) => c !== null && String(c).trim() !== "" && isNaN(Number(String(c).replace(/,/g, "")))) as string[];
    let golongan = cols.golonganCol !== null ? String(row[cols.golonganCol] ?? "").trim() : (textCells[0] ?? "").trim();
    if (!golongan) continue;

    const lower = golongan.toLowerCase();
    if (/(total|subtotal|jumlah\s*(total|seluruh)?\s*$)/.test(lower)) {
      if (/(total)/.test(lower)) warnings.push(`Baris "${golongan}" dilewati (baris total).`);
      continue;
    }

    const nilai = cols.nilaiCol !== null
      ? toNumber(row[cols.nilaiCol])
      : toNumber([...row].reverse().find((c) => toNumber(c) !== null));

    const pelanggan = cols.pelangganCol !== null ? toNumber(row[cols.pelangganCol]) : null;
    const lembar = cols.lembarCol !== null ? toNumber(row[cols.lembarCol]) : null;
    const uts = cols.utsCol !== null ? toNumber(row[cols.utsCol]) : null;
    const ket = cols.ketCol !== null ? String(row[cols.ketCol] ?? "").trim() : undefined;

    if ((nilai === null || nilai === 0) && !pelanggan && !lembar) continue;
    if (nilai === null) continue;

    rows.push({
      golongan,
      jumlahPelanggan: pelanggan,
      lembarRekening: lembar,
      nilaiRekening: nilai,
      uangSusulan: uts,
      keterangan: ket || undefined,
    });
    totalNilai += nilai;
  }

  if (rows.length === 0) {
    warnings.push("Tidak ada baris data yang terbaca. Periksa format file Excel Anda.");
  }

  const { month, year } = detectPeriod(matrix, new Date().getFullYear());

  return {
    rows,
    headers,
    headerRowIndex,
    sheetName: bestSheet,
    sheetNames,
    suggestedMonth: month,
    suggestedYear: year,
    totalNilai,
    warnings,
  };
}
