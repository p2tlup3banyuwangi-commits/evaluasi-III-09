// Klien Google Gemini lewat REST API — tanpa dependensi tambahan.
// Kunci disimpan di env GEMINI_API_KEY (Vercel: Settings > Environment Variables).
// GEMINI_BASE_URL boleh diarahkan ke server lain (dipakai untuk uji lokal).
// GEMINI_MODEL bersifat opsional. Google rutin memensiunkan model lama
// (gemini-2.5-flash dipensiunkan 2026), jadi klien ini otomatis mencoba
// daftar model terbaru satu per satu dan mengingat model yang berhasil.

const BASE = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const BATAS_WAKTU_MS = 90_000;

// Urutan kandidat model: yang teratas paling diutamakan.
// gemini-3.8-flash & gemini-3.5-flash-lite & gemini-4-hydrogen = kuota gratis tersedia.
const PRIORITAS_MODEL = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-4-hydrogen",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

// Kata penanda model non-teks; tidak dipakai untuk chat/narasi
const KATA_DITOLAK = [
  "embedding", "aqa", "tts", "image", "imagen", "audio", "live", "veo",
  "native", "thinking", "robotics", "computer-use", "transcribe", "translate", "lyria", "omni",
];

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

/** Panggil Gemini generateContent dan kembalikan teks jawabannya.
 *  Kandidat model dicoba berurutan sampai satu berhasil; model pemenang diingat. */
export async function panggilGemini(opsi: OpsiGemini): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new KesalahanAi(
      "Fitur AI belum dikonfigurasi. Pasang kunci Gemini: Vercel > Project > Settings > Environment Variables, tambah GEMINI_API_KEY, lalu Redeploy.",
      true
    );
  }

  // Susun daftar kandidat model yang akan dicoba
  let kandidat: string[];
  if (modelAktif) {
    kandidat = [modelAktif];
  } else {
    const daftar = await daftarModelTersedia(key);
    // bila daftar berhasil dibaca: prioritas yang memang ada di daftar; bila gagal: pakai daftar bawaan
    const prioritas = PRIORITAS_MODEL.filter((m) => daftar.length === 0 || daftar.includes(m));
    const lainnya = daftar.filter((m) => !PRIORITAS_MODEL.includes(m));
    kandidat = Array.from(new Set([...prioritas, ...lainnya]));
  }

  if (kandidat.length === 0) {
    throw new KesalahanAi(
      "Tidak ada model Gemini yang tersedia untuk kunci API ini. Buat kunci baru di aistudio.google.com/apikey lalu perbarui GEMINI_API_KEY di Vercel.",
      true
    );
  }

  let pesanTerakhir: KesalahanAi | null = null;
  for (const model of kandidat) {
    const res = await mintaGemini(key, model, opsi);

    if (res.ok) {
      modelAktif = model; // ingat model yang berhasil untuk permintaan berikutnya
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

    // Baca pesan galat dari Google
    let pesanApi = "";
    try {
      const j = await res.json();
      pesanApi = j?.error?.message ?? "";
    } catch {
      /* abaikan */
    }

    // Kesalahan fatal pada kunci -> jangan coba model lain, langsung laporkan
    if (res.status === 400 && /api key/i.test(pesanApi)) {
      throw new KesalahanAi("Kunci API Gemini tidak valid. Periksa nilai GEMINI_API_KEY di Vercel.", true);
    }
    if (res.status === 403) {
      throw new KesalahanAi("Kunci API Gemini ditolak (akses dilarang). Pastikan kunci aktif dan punya izin Generative Language API.", true);
    }
    if (res.status === 400 && /location is not supported/i.test(pesanApi)) {
      throw new KesalahanAi("Wilayah server tidak didukung layanan Gemini untuk kunci ini.", true);
    }

    // Kesalahan per-model (404 = model tidak ada, 429 = kuota model habis, 5xx = sibuk)
    // -> lanjut ke kandidat berikutnya
    if (res.status === 404) {
      pesanTerakhir = new KesalahanAi(
        `Model Gemini tidak tersedia untuk kunci ini (sudah dicoba: ${kandidat.join(", ")}). Buat kunci baru di aistudio.google.com/apikey bila berlanjut.`,
        true
      );
      continue;
    }
    if (res.status === 429) {
      pesanTerakhir = new KesalahanAi(
        `Kuota model ${model} habis atau terlalu sering meminta; mencoba model lain. Bila terus terjadi, tunggu beberapa menit lalu coba lagi.`
      );
      continue;
    }
    if (res.status >= 500) {
      pesanTerakhir = new KesalahanAi(`Server Gemini sibuk saat memakai model ${model}; mencoba model lain.`);
      continue;
    }

    // Kesalahan 4xx lain -> langsung gagal
    throw new KesalahanAi(pesanApi || `Gemini menolak permintaan (HTTP ${res.status}) pada model ${model}.`);
  }

  throw pesanTerakhir ?? new KesalahanAi("Semua model Gemini gagal dipakai. Coba lagi beberapa saat.");
}
