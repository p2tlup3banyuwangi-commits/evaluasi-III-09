// Klien Google Gemini lewat REST API — tanpa dependensi tambahan.
// Kunci disimpan di env GEMINI_API_KEY (Vercel: Settings > Environment Variables).
// GEMINI_BASE_URL boleh diarahkan ke server lain (dipakai untuk uji lokal).

const BASE = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const BATAS_WAKTU_MS = 90_000;

/** True bila kunci API sudah diatur di server */
export function aiTerkonfigurasi(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function namaModel(): string {
  return MODEL;
}

/** Kesalahan AI dengan pesan siap-tampilkan ke pengguna */
export class KesalahanAi extends Error {
  butuhKey: boolean;
  constructor(pesan: string, butuhKey = false) {
    super(pesan);
    this.name = "KesalahanAi";
    this.butuhKey = butuhKey;
  }
}

interface OpsiGemini {
  sistem?: string; // system instruction
  pengguna: string; // isi prompt utama
  temperature?: number;
}

/** Panggil Gemini generateContent dan kembalikan teks jawabannya */
export async function panggilGemini(opsi: OpsiGemini): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new KesalahanAi(
      "Fitur AI belum dikonfigurasi. Pasang kunci Gemini: Vercel > Project > Settings > Environment Variables, tambah GEMINI_API_KEY, lalu Redeploy.",
      true
    );
  }

  const generationConfig: Record<string, unknown> = {
    temperature: opsi.temperature ?? 0.4,
  };
  // gemini-2.5-flash punya mode "thinking" bawaan; matikan agar jawaban cepat & tidak terpotong
  if (MODEL.includes("2.5") && MODEL.includes("flash")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const isi: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: opsi.pengguna }] }],
    generationConfig,
  };
  if (opsi.sistem) {
    isi.systemInstruction = { parts: [{ text: opsi.sistem }] };
  }

  const kontroler = new AbortController();
  const timer = setTimeout(() => kontroler.abort(), BATAS_WAKTU_MS);
  let res: Response;
  try {
    res = await fetch(`${BASE}/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isi),
      signal: kontroler.signal,
    });
  } catch {
    return Promise.reject(new KesalahanAi("Tidak dapat menghubungi layanan Gemini. Periksa koneksi server atau coba lagi."));
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let pesanApi = "";
    try {
      const j = await res.json();
      pesanApi = j?.error?.message ?? "";
    } catch {
      /* abaikan */
    }
    if (res.status === 400 && /api key/i.test(pesanApi)) {
      throw new KesalahanAi("Kunci API Gemini tidak valid. Periksa nilai GEMINI_API_KEY di Vercel.", true);
    }
    if (res.status === 403) {
      throw new KesalahanAi("Kunci API Gemini ditolak (akses dilarang). Pastikan kunci aktif dan punya izin Generative Language API.", true);
    }
    if (res.status === 429) {
      throw new KesalahanAi("Kuota Gemini habis atau terlalu sering meminta. Tunggu sebentar lalu coba lagi (kuota gratis Gemini cukup untuk pemakaian evaluasi bulanan).");
    }
    if (res.status === 404) {
      throw new KesalahanAi(`Model "${MODEL}" tidak ditemukan. Periksa nilai GEMINI_MODEL (mis. gemini-2.5-flash).`);
    }
    if (res.status >= 500) {
      throw new KesalahanAi("Server Gemini sedang sibuk. Coba lagi beberapa saat.");
    }
    throw new KesalahanAi(pesanApi || `Gemini menolak permintaan (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const teks: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("")
    .trim();
  if (!teks) {
    throw new KesalahanAi("Gemini tidak mengembalikan jawaban. Coba ulangi permintaan.");
  }
  return teks;
}
