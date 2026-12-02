import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { KesalahanAi, aiTerkonfigurasi, panggilGemini } from "@/lib/ai";
import { konteksKeTeks, kumpulkanKonteks } from "@/lib/konteks-ai";
import { konteksSpreadsheet } from "@/lib/baca-sheet-server";
import { konteksSimpel } from "@/lib/simpel-server";

export const maxDuration = 60;

const INSTRUKSI_SISTEM = `Anda asisten data penjualan tenaga listrik PLN unit TUL III-09.
Jawab PERTANYAAN pengguna HANYA dari KONTEKS yang diberikan, yaitu gabungan:
(1) DATA EVALUASI dari database laporan bulanan,
(2) DATA SPREADSHEET TERHUBUNG yang dibaca real-time dari Google Sheets (mis. monitoring susut, GAP & potensi, EWS, jual-beli), dan
(3) DATA SIMPEL-S yang dibaca real-time dari aplikasi monitoring susut PLN (rekap susut per wilayah, neraca energi, tren bulanan).
Angka harus persis dari konteks. Bila jawaban berasal dari spreadsheet/SIMPEL-S, sebutkan sumbernya (nama spreadsheet/sheet atau "SIMPEL-S") secara singkat.
Bila sumber tidak memuat jawabannya, katakan dengan jujur bahwa data tidak tersedia dan sarankan periode atau data lain.
Jawaban ringkas 1-4 kalimat Bahasa Indonesia formal; boleh memakai Rp, persen, dan satuan kWh. Dilarang mengarang.`;

interface PesanRiwayat {
  peran: "user" | "ai";
  teks: string;
}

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

  let pesan = "";
  let bulan: number | undefined;
  let tahun: number | undefined;
  let riwayat: PesanRiwayat[] = [];
  try {
    const body = await request.json();
    pesan = String(body?.pesan ?? "").trim();
    bulan = Number(body?.bulan) || undefined;
    tahun = Number(body?.tahun) || undefined;
    riwayat = Array.isArray(body?.riwayat) ? body.riwayat.slice(-6) : [];
  } catch {
    /* tangani di bawah */
  }
  if (!pesan) {
    return NextResponse.json({ error: "Pertanyaan tidak boleh kosong." }, { status: 400 });
  }
  if (pesan.length > 1000) pesan = pesan.slice(0, 1000);

  // Konteks database + data spreadsheet real-time + SIMPEL-S (kegagalan satu sumber tidak menggagalkan jawaban)
  const [konteks, blokSheet, blokSimpel] = await Promise.all([
    kumpulkanKonteks(bulan, tahun).catch(() => null),
    konteksSpreadsheet().catch(() => ""),
    konteksSimpel().catch(() => ""),
  ]);
  if (!konteks && !blokSheet && !blokSimpel) {
    return NextResponse.json(
      { error: "Belum ada data laporan, tidak ada spreadsheet terhubung, dan SIMPEL-S tidak bisa dibaca." },
      { status: 404 }
    );
  }

  const barisRiwayat = riwayat
    .filter((r) => r && (r.peran === "user" || r.peran === "ai") && typeof r.teks === "string")
    .map((r) => `${r.peran === "user" ? "Pengguna" : "Asisten"}: ${r.teks.slice(0, 500)}`)
    .join("\n");

  const bagianKonteks: string[] = [];
  if (konteks) {
    bagianKonteks.push(`(1) DATA EVALUASI DATABASE (${konteks.periode}):\n${konteksKeTeks(konteks)}`);
  }
  if (blokSheet) {
    bagianKonteks.push(`(2) DATA SPREADSHEET TERHUBUNG — REAL-TIME dari Google Sheets:\n${blokSheet}`);
  }
  if (blokSimpel) {
    bagianKonteks.push(`(3) DATA SIMPEL-S — REAL-TIME dari aplikasi monitoring susut PLN:\n${blokSimpel}`);
  }

  const prompt = [
    "[TUGAS: CHAT]",
    "KONTEKS DATA:",
    ...bagianKonteks,
    barisRiwayat ? `\nRIWAYAT PERCAKAPAN:\n${barisRiwayat}` : "",
    `\nPERTANYAAN: ${pesan}`,
  ].join("\n");

  try {
    const jawaban = await panggilGemini({
      sistem: INSTRUKSI_SISTEM,
      pengguna: prompt,
      temperature: 0.2,
    });
    return NextResponse.json({ jawaban, periode: konteks?.periode ?? "Data real-time (Spreadsheet/SIMPEL-S)" });
  } catch (e) {
    if (e instanceof KesalahanAi) {
      return NextResponse.json({ error: e.message, butuhKey: e.butuhKey }, { status: 502 });
    }
    return NextResponse.json({ error: "Gagal menjawab. Coba lagi." }, { status: 500 });
  }
}
