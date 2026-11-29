import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { KesalahanAi, aiTerkonfigurasi, panggilGemini } from "@/lib/ai";
import { konteksKeTeks, kumpulkanKonteks } from "@/lib/konteks-ai";

export const maxDuration = 60;

const INSTRUKSI_SISTEM = `Anda merangkum data penjualan tenaga listrik untuk kartu ringkasan dashboard manajemen PLN unit TUL III-09.
Balas TEPAT 4 sampai 5 kalimat Bahasa Indonesia formal, teks mengalir tanpa poin bernomor dan tanpa markdown.
Hanya gunakan angka dari DATA EVALUASI. Satu kalimat menyebut capaian target bila target tersedia.
Bila data penting tidak tersedia, cukup sebutkan sekali secara singkat.`;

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
    return NextResponse.json({ error: "Belum ada data laporan untuk diringkas." }, { status: 404 });
  }

  try {
    const ringkasan = await panggilGemini({
      sistem: INSTRUKSI_SISTEM,
      pengguna: `[TUGAS: RINGKASAN] Periode: ${konteks.periode}\n\nDATA EVALUASI:\n${konteksKeTeks(konteks)}`,
      temperature: 0.3,
    });
    return NextResponse.json({ ringkasan, periode: konteks.periode });
  } catch (e) {
    if (e instanceof KesalahanAi) {
      return NextResponse.json({ error: e.message, butuhKey: e.butuhKey }, { status: 502 });
    }
    return NextResponse.json({ error: "Gagal membuat ringkasan. Coba lagi." }, { status: 500 });
  }
}
