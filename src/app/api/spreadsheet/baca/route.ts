import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Kata kunci baris yang menarik untuk evaluasi (pencocokan tanpa memedulikan besar kecil huruf) */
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
];
const MAX_METRIK = 40;
const MAX_NILAI = 14;
const MAX_SCAN_BARIS = 300;
const MAX_PRATINJAU_BARIS = 12;
const MAX_PRATINJAU_KOLOM = 10;
const MAX_UNDUH = 20 * 1024 * 1024; // 20 MB

// Nama bulan (Indonesia) untuk deteksi kolom periode pada header sheet
const BULAN_TOKEN: Record<string, number> = {
  jan: 1, januari: 1, feb: 2, februari: 2, peb: 2, pebruari: 2, mar: 3, maret: 3,
  apr: 4, april: 4, mei: 5, jun: 6, juni: 6, jul: 7, juli: 7,
  agu: 8, agt: 8, ags: 8, agustus: 8, sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, nov: 11, november: 11, des: 12, desember: 12,
};

/** GET ?id=&bulan=&tahun= — baca isi spreadsheet langsung dari Google (real-time, tanpa cache).
 *  Bila bulan/tahun diberikan, tiap metrik ikut mendapat nilai pada kolom bulan terpilih
 *  (dan bulan sebelumnya) bila header bulan dikenali di sheetnya. */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const q = request.nextUrl.searchParams;
  const id = q.get("id");
  if (!id) {
    return NextResponse.json({ error: "Parameter id wajib." }, { status: 400 });
  }
  const bQ = Number(q.get("bulan"));
  const tQ = Number(q.get("tahun"));
  const bulanPilih = bQ >= 1 && bQ <= 12 ? bQ : null;
  const tahunPilih = tQ >= 2000 && tQ <= 2100 ? tQ : null;
  const link = await db.spreadsheetLink.findUnique({ where: { id } });
  if (!link || !link.aktif) {
    return NextResponse.json({ error: "Tautan tidak ditemukan." }, { status: 404 });
  }
  if (!link.docId) {
    return NextResponse.json({ error: "Tautan tidak memiliki ID dokumen Google Sheets." }, { status: 400 });
  }

  // Unduh workbook sebagai xlsx langsung dari Google
  let buffer: Buffer;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const urlEkspor = `https://docs.google.com/spreadsheets/d/${link.docId}/export?format=xlsx`;
    const res = await fetch(urlEkspor, { signal: controller.signal, redirect: "follow" });
    clearTimeout(timer);
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            "Google menolak unduhan (status " +
            res.status +
            "). Pastikan sheet dibagikan Anyone with the link: Viewer.",
        },
        { status: 502 }
      );
    }
    const tipe = res.headers.get("content-type") ?? "";
    if (tipe.includes("html")) {
      return NextResponse.json(
        {
          error:
            "Spreadsheet ini tidak bisa dibaca otomatis karena setelan berbagi belum publik. Ubah ke Anyone with the link: Viewer, lalu baca ulang.",
        },
        { status: 502 }
      );
    }
    const panjang = Number(res.headers.get("content-length") ?? "0");
    if (panjang > MAX_UNDUH) {
      return NextResponse.json({ error: "Ukuran file melebihi 20 MB." }, { status: 413 });
    }
    const ab = await res.arrayBuffer();
    if (ab.byteLength > MAX_UNDUH) {
      return NextResponse.json({ error: "Ukuran file melebihi 20 MB." }, { status: 413 });
    }
    buffer = Buffer.from(ab);
  } catch {
    return NextResponse.json(
      { error: "Gagal mengunduh dari Google (jaringan/waktu habis). Coba lagi." },
      { status: 502 }
    );
  }

  // Parse workbook
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, { type: "buffer" });
  } catch {
    return NextResponse.json(
      { error: "Isi tautan bukan workbook Excel yang dapat dibaca." },
      { status: 502 }
    );
  }

  const sheets: { nama: string; baris: number; kolom: number }[] = [];
  const metrik: {
    sheet: string;
    label: string;
    nilai: number[];
    nilaiBulan: number | null;
    nilaiBulanLalu: number | null;
  }[] = [];
  let headerBulanDitemukan = false;

  /** Petakan nomor bulan -> indeks kolom dari baris header yang berisi nama bulan.
   *  null bila baris ini bukan header bulanan (perlu >= 3 nama bulan dikenali). */
  function petaBulanDariBaris(bar: unknown[]): Map<number, number> | null {
    const peta = new Map<number, number>();
    for (let c = 0; c < bar.length; c++) {
      const teks = String(bar[c] ?? "").trim().toLowerCase().replace(/[.:]+$/, "");
      if (!teks || teks.length > 12) continue;
      const no = BULAN_TOKEN[teks];
      if (no && !peta.has(no)) peta.set(no, c);
    }
    // Harus dikenali cukup banyak bulan agar layak disebut header bulanan
    return peta.size >= 3 ? peta : null;
  }

  for (const nama of wb.SheetNames) {
    const ws = wb.Sheets[nama];
    if (!ws) continue;

    // Ukuran sheet
    let baris = 0;
    let kolom = 0;
    const ref = ws["!ref"];
    if (ref) {
      const rng = XLSX.utils.decode_range(ref);
      baris = rng.e.r - rng.s.r + 1;
      kolom = rng.e.c - rng.s.c + 1;
    }
    sheets.push({ nama, baris, kolom });

    const matriks = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: null,
      raw: true,
    });

    // Deteksi header bulanan (per sheet, baris teratas yang memuat ≥3 nama bulan)
    let petaBulan: Map<number, number> | null = null;
    if (bulanPilih !== null) {
      const batasHeader = Math.min(matriks.length, 30);
      for (let i = 0; i < batasHeader; i++) {
        const peta = petaBulanDariBaris(matriks[i] ?? []);
        if (peta) {
          petaBulan = peta;
          break;
        }
      }
      if (petaBulan) headerBulanDitemukan = true;
    }

    // Pindai baris berlabel kata kunci -> ambil angka di kanannya
    if (metrik.length < MAX_METRIK) {
      const batas = Math.min(matriks.length, MAX_SCAN_BARIS);
      for (let i = 0; i < batas && metrik.length < MAX_METRIK; i++) {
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
        for (let c = 3; c < bar.length && nilai.length < MAX_NILAI; c++) {
          const v = bar[c];
          if (typeof v === "number" && isFinite(v)) nilai.push(Math.round(v * 100) / 100);
        }
        if (nilai.length === 0 && !petaBulan) continue;

        // Nilai pada kolom bulan terpilih & bulan sebelumnya (bila header dikenali)
        let nilaiBulan: number | null = null;
        let nilaiBulanLalu: number | null = null;
        if (petaBulan && bulanPilih !== null) {
          const ambilKolom = (no: number) => {
            const c = petaBulan.get(no);
            if (c === undefined) return null;
            // Telusuri kolom itu & 2 kolom di kanannya (jika sel digabung/kosong)
            for (let cc = c; cc <= c + 2 && cc < bar.length; cc++) {
              const v = bar[cc];
              if (typeof v === "number" && isFinite(v)) return Math.round(v * 100) / 100;
            }
            return null;
          };
          nilaiBulan = ambilKolom(bulanPilih);
          const lalu = bulanPilih === 1 ? 12 : bulanPilih - 1;
          // Januari: bulan lalu = Desember tahun lama — kolomnya tak ada di sheet tahun ini
          nilaiBulanLalu = bulanPilih === 1 ? null : ambilKolom(lalu);
        }

        if (nilai.length > 0 || nilaiBulan !== null || nilaiBulanLalu !== null) {
          metrik.push({ sheet: nama, label: label.slice(0, 90), nilai, nilaiBulan, nilaiBulanLalu });
        }
      }
    }
  }

  // Pratinjau sheet pertama (ekspor xlsx Google selalu berisi semua sheet berurutan;
  // gid tautan tidak bisa dipetakan ke nama sheet di file xlsx)
  const namaPratinjau = wb.SheetNames[0];
  const wsP = namaPratinjau ? wb.Sheets[namaPratinjau] : undefined;
  let pratinjau: { sheet: string; baris: string[][] } = { sheet: "", baris: [] };
  if (wsP) {
    const matriks = XLSX.utils.sheet_to_json<string[]>(wsP, {
      header: 1,
      defval: "",
      raw: false,
    });
    const ambil = matriks
      .slice(0, MAX_PRATINJAU_BARIS)
      .map((bar) =>
        (bar ?? []).slice(0, MAX_PRATINJAU_KOLOM).map((c) => String(c ?? "").slice(0, 40))
      );
    pratinjau = { sheet: namaPratinjau, baris: ambil };
  }

  return NextResponse.json({
    judul: link.judul,
    dibacaPada: new Date().toISOString(),
    jumlahSheet: sheets.length,
    sheets,
    metrik,
    pratinjau,
    bulan: bulanPilih,
    tahun: tahunPilih,
    periodeDikenali: headerBulanDitemukan,
  });
}
