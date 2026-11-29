// Klien Google Gemini lewat REST API — tanpa dependensi tambahan.
// Kunci disimpan di env GEMINI_API_KEY (Vercel: Settings > Environment Variables).
// GEMINI_BASE_URL boleh diarahkan ke server lain (dipakai untuk uji lokal).
// GEMINI_MODEL bersifat opsional; bila model utama tidak tersedia untuk
// kunci yang dipakai, klien otomatis bertanya ke Google (ListModels) lalu
// memakai model flash yang benar-benar tersedia, dan mengingatnya.

const BASE = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const BATAS_WAKTU_MS = 90_000;

// Urutan kecocokan bila harus memilih model pengganti dari daftar tersedia
const PRIORITAS_MODEL = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-flash-latest",
];

// Kata yang menandakan model non-teks; tidak dipakai untuk chat/narasi
const KATA_DITOLAK = ["embedding", "aqa", "tts", "image", "imagen", "audio", "live", "veo", "native", "thinking", "robotics", "computer-use"];

let modelAktif: string | null = null; // cache: model yang terbukti bisa dipakai

/** True bila kunci API sudah diatur di server */
export function aiTerkonfigurasi(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function namaModel(): string {
  return modelAktif ?? MODEL;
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

/** Susun & kirim satu permintaan generateContent */
async function mintaGemini(key: string, model: string, opsi: OpsiGemini): Promise<Response> {
  const generationConfig: Record<string, unknown> = {
    temperature: opsi.temperature ?? 0.4,
  };
  // model 2.5 flash punya mode "thinking" bawaan; matikan agar jawaban cepat & tidak terpotong
  if (model.includes("2.5") && model.includes("flash")) {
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
  try {
    return await fetch(`${BASE}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isi),
      signal: kontroler.signal,
    });
  } catch {
    throw new KesalahanAi("Tidak dapat menghubungi layanan Gemini. Periksa koneksi server atau coba lagi.");
  } finally {
    clearTimeout(timer);
  }
}

interface InfoModel {
  name?: string;
  supportedGenerationMethods?: string[];
}

/** Minta daftar model yang tersedia untuk kunci ini dari Google */
async function daftarModelTersedia(key: string): Promise<string[]> {
  try {
    const res = await fetch(`${BASE}/v1beta/models?key=${encodeURIComponent(key)}&pageSize=100`, {
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return ((data?.models ?? []) as InfoModel[])
      .filter((m) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
      .map((m) => String(m.name ?? "").replace(/^models\//, ""))
      .filter((n) => {
        const kecil = n.toLowerCase();
        return !KATA_DITOLAK.some((k) => kecil.includes(k));
      });
  } catch {
    return [];
  }
}

/** Pilih model terbaik dari daftar yang tersedia */
function pilihPengganti(daftar: string[], utama: string): string | null {
  if (daftar.includes(utama)) return utama;
  for (const p of PRIORITAS_MODEL) {
    if (daftar.includes(p)) return p;
  }
  return daftar[0] ?? null;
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

  let model = modelAktif ?? MODEL;
  let res = await mintaGemini(key, model, opsi);

  // Model utama tidak tersedia untuk kunci ini -> cari pengganti otomatis
  if (res.status === 404 && modelAktif === null) {
    const daftar = await daftarModelTersedia(key);
    if (daftar.length === 0) {
      throw new KesalahanAi(
        `Model "${model}" tidak tersedia untuk kunci API ini dan daftar model tidak dapat dibaca. Kemungkinan kunci dibuat lewat Google Cloud tanpa mengaktifkan Generative Language API. Buat kunci baru di aistudio.google.com/apikey lalu perbarui GEMINI_API_KEY di Vercel.`,
        true
      );
    }
    const pengganti = pilihPengganti(daftar, MODEL);
    if (!pengganti) {
      throw new KesalahanAi(
        `Model "${model}" tidak tersedia untuk kunci API ini dan tidak ada model teks lain yang dapat dipakai. Buat kunci baru di aistudio.google.com/apikey.`,
        true
      );
    }
    modelAktif = pengganti;
    model = pengganti;
    res = await mintaGemini(key, model, opsi);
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
      throw new KesalahanAi(`Model "${model}" tidak ditemukan. Coba atur GEMINI_MODEL di Vercel (mis. gemini-2.0-flash) lalu Redeploy.`);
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
