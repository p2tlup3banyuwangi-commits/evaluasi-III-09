import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { KesalahanAi, aiTerkonfigurasi, namaModel, panggilGemini } from "@/lib/ai";
import { konteksKeTeks, kumpulkanKonteks } from "@/lib/konteks-ai";

export const maxDuration = 60;

const INSTRUKSI_SISTEM = `Anda analis penjualan tenaga listrik PT PLN (Persero) yang menyusun narasi evaluasi bulanan resmi untuk manajemen unit TUL III-09. Tulis dalam Bahasa Indonesia gaya dinas formal, profesional, dan lugas.

ATURAN WAJIB:
- Gunakan HANYA angka dan fakta dari DATA EVALUASI yang diberikan. Dilarang mengarang angka.
- Bila suatu data tidak tersedia di DATA EVALUASI, tulis "data belum tersedia".
- Teks polos tanpa markdown (tanpa **, tanpa tanda #). Judul bagian ditulis dengan angka dan huruf kapital.
- Struktur wajib:
1. PENDAHULUAN — paragraf konteks periode, unit, dan sumber data (AP2T Versi Pusat Laporan 1 & 2, serta EIS TUL III-07 bila tersedia).
2. CAPAIAN UTAMA — pendapatan, kWh, pelanggan, tarif efektif, capaian target bulan dan kumulatif (bila target tersedia), serta pertumbuhan dibanding periode sebelumnya berdasarkan TREN.
3. ANALISIS KOMPOSISI — golongan kontributor terbesar, komposisi prabayar vs pascabayar, dan catatan singkat golongan yang menonjol.
4. VALIDASI DAN REKONSILIASI — hasil validasi TOTAL = LPB + Pasca serta rekonsiliasi EIS (bila ada).
5. CATATAN DAN PERMASALAHAN — temuan yang perlu ditelusuri; bila tidak ada, nyatakan tidak ada catatan berarti.
6. KESIMPULAN DAN REKOMENDASI — 2 sampai 4 rekomendasi tindak lanjut yang wajar secara operasional distribusi listrik.
- Panjang 400-700 kata. Jangan menyebut bahwa Anda adalah kecerdasan buatan.`;

export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  if (!aiTerkonfigurasi()) {
    return NextResponse.json(
      { error: "Fitur AI belum dikonfigurasi di server (isi salah satu env: ZAI_API_KEY, NVIDIA_API_KEY, OPENCODE_API_KEY, atau GEMINI_API_KEY).", butuhKey: true },
      { status: 503 }
    );
  }

  let bulan: number | undefined;
  let tahun: number | undefined;
  try {
    const body = await request.json();
    bulan = Number(body?.bulan) || undefined;
    tahun = Number(body?.tahun) || undefined;
  } catch {
    /* boleh tanpa body */
  }

  const konteks = await kumpulkanKonteks(bulan, tahun);
  if (!konteks) {
    return NextResponse.json({ error: "Belum ada data laporan untuk dievaluasi." }, { status: 404 });
  }

  try {
    const narasi = await panggilGemini({
      sistem: INSTRUKSI_SISTEM,
      pengguna: `[TUGAS: NARASI] Periode: ${konteks.periode}\n\nDATA EVALUASI:\n${konteksKeTeks(konteks)}`,
      temperature: 0.4,
    });
    return NextResponse.json({ narasi, periode: konteks.periode, model: namaModel() });
  } catch (e) {
    if (e instanceof KesalahanAi) {
      return NextResponse.json({ error: e.message, butuhKey: e.butuhKey }, { status: 502 });
    }
    return NextResponse.json({ error: "Gagal membuat narasi. Coba lagi." }, { status: 500 });
  }
}
