// Pembaca isi Google Sheets di sisi server untuk konteks Asisten AI.
// Mengunduh workbook publik via /export?format=xlsx, memetik baris metrik
// penting (susut, capaian, target, jual, salur, gap, EWS, kode ULP), dan
// menyusun blok teks ringkas untuk prompt. Cache TTL 5 menit per dokumen
// supaya pertanyaan AI beruntun tidak mengunduh ulang file yang sama.
// Kegagalan satu tautan (privat, jaringan) tidak menggagalkan keseluruhan.
import * as XLSX from "xlsx";
import { db } from "@/lib/db";

const KATA_KUNCI = [
  "susut",
  "capaian",
  "target",
  "realisasi",
  "jual",
  "salur",
  "gap",
  "ews",
  "mom",
  "up3",
  "bwk",
  "rgj",
  "mcr",
  "jjg",
  "gtg",
  "ulp",
  "potensi",
  "kegiatan",
  "penekanan",
];
const TTL_CACHE_MS = 5 * 60 * 1000;
const MAKS_METRIK = 30;
const MAKS_NILAI_TAMPIL = 6;
const MAKS_SCAN_BARIS = 300;
const BATAS_WAKTU_MS = 15_000;
const MAKS_UNDUH = 20 * 1024 * 1024;

const cache = new Map<string, { pada: number; blok: string }>();

const f = (n: number) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** Unduh dan pindai satu workbook; kembalikan blok teks atau null bila gagal */
async function bacaBlok(
  docId: string,
  judul: string,
  kategori: string | null,
  tahun: number | null
): Promise<string | null> {
  let buffer: Buffer;
  try {
    const kontroler = new AbortController();
    const timer = setTimeout(() => kontroler.abort(), BATAS_WAKTU_MS);
    const res = await fetch(
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=xlsx`,
      { signal: kontroler.signal, redirect: "follow" }
    );
    clearTimeout(timer);
    const tipe = res.headers.get("content-type") ?? "";
    if (!res.ok || tipe.includes("html")) return null;
    const ab = await res.arrayBuffer();
    if (ab.byteLength === 0 || ab.byteLength > MAKS_UNDUH) return null;
    buffer = Buffer.from(ab);
  } catch {
    return null;
  }

  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, { type: "buffer" });
  } catch {
    return null;
  }

  const baris: string[] = [];
  let jumlahSheet = 0;

  for (const nama of wb.SheetNames) {
    const ws = wb.Sheets[nama];
    if (!ws) continue;
    jumlahSheet += 1;
    if (baris.length >= MAKS_METRIK) continue;
    const matriks = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: null,
      raw: true,
    });
    const batas = Math.min(matriks.length, MAKS_SCAN_BARIS);
    for (let i = 0; i < batas && baris.length < MAKS_METRIK; i++) {
      const bar = matriks[i] ?? [];
      const label = bar
        .slice(0, 3)
        .filter((c) => c !== null && c !== undefined && String(c).trim() !== "")
        .map((c) => String(c))
        .join(" ")
        .trim();
      if (!label) continue;
      const lower = label.toLowerCase();
      if (!KATA_KUNCI.some((k) => lower.includes(k))) continue;
      const nilai: number[] = [];
      for (let c = 3; c < bar.length && nilai.length < MAKS_NILAI_TAMPIL; c++) {
        const v = bar[c];
        if (typeof v === "number" && isFinite(v)) nilai.push(Math.round(v * 100) / 100);
      }
      if (nilai.length > 0) {
        baris.push(`[${nama}] ${label.slice(0, 80)} = ${nilai.map(f).join(" | ")}`);
      }
    }
  }

  if (baris.length === 0) return null;
  const tanda = [kategori ?? "LAINNYA", tahun ? `tahun ${tahun}` : null]
    .filter(Boolean)
    .join(", ");
  const header = `SPREADSHEET "${judul}" (${tanda}; ${jumlahSheet} sheet; dibaca real-time dari Google):`;
  return header + "\n" + baris.map((b) => `  ${b}`).join("\n");
}

/** Kumpulkan blok konteks dari semua spreadsheet terhubung (maks 3 terbaru).
 *  Selalu selesai — kegagalan ditandai singkat, tidak pernah melempar error. */
export async function konteksSpreadsheet(maks = 3): Promise<string> {
  let links: { docId: string | null; judul: string; kategori: string | null; tahun: number | null }[] = [];
  try {
    links = await db.spreadsheetLink.findMany({
      where: { aktif: true, docId: { not: null } },
      orderBy: [{ createdAt: "desc" }],
      take: maks,
    });
  } catch {
    return "";
  }

  const hasil = await Promise.allSettled(
    links.map(async (l) => {
      const docId = l.docId as string;
      const kunciCache = `${docId}`;
      const tersimpan = cache.get(kunciCache);
      if (tersimpan && Date.now() - tersimpan.pada < TTL_CACHE_MS) {
        return tersimpan.blok;
      }
      const blok = await bacaBlok(docId, l.judul, l.kategori, l.tahun);
      if (blok) cache.set(kunciCache, { pada: Date.now(), blok });
      // Jaga ukuran cache
      if (cache.size > 20) {
        const tertua = [...cache.entries()].sort((a, b) => a[1].pada - b[1].pada)[0];
        if (tertua) cache.delete(tertua[0]);
      }
      return blok;
    })
  );

  const blok: string[] = [];
  const gagal: string[] = [];
  for (let i = 0; i < hasil.length; i++) {
    const r = hasil[i];
    if (r.status === "fulfilled" && r.value) blok.push(r.value);
    else gagal.push(links[i].judul);
  }

  if (blok.length === 0) return "";
  const catatan = gagal.length > 0 ? `\n(Catatan: ${gagal.length} spreadsheet lain tidak dapat dibaca otomatis.)` : "";
  return blok.join("\n\n") + catatan;
}
