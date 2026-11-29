// ===== Klien AI multi-penyedia untuk Portal Evaluasi TUL III-09 =====
// Isi SALAH SATU atau beberapa kunci berikut di Vercel (Settings > Environment Variables):
//   NVIDIA_API_KEY   -> NVIDIA NIM    (https://integrate.api.nvidia.com/v1)  format OpenAI
//   OPENCODE_API_KEY -> OpenCode Zen  (https://opencode.ai/zen/v1)           format OpenAI
//   ZAI_API_KEY      -> Z.ai GLM      (https://api.z.ai/api/paas/v4)         format OpenAI
//   GEMINI_API_KEY   -> Google Gemini (https://generativelanguage.googleapis.com) cadangan
// Urutan percobaan: env AI_URUTAN (opsional, mis. "zai,nvidia") atau bawaan
// nvidia -> opencode -> zai -> gemini. Setiap penyedia dicoba dengan daftar
// kandidat model satu per satu; daftar /models tiap penyedia dibaca otomatis
// agar nama model tidak pernah salah. Kombinasi penyedia+model yang berhasil
// diingat (cache) dan dipakai lagi untuk permintaan berikutnya.
// Tahan banting: kunci salah, kuota habis, model dipensiunkan, atau server
// sibuk tidak akan merusak fitur AI — sistem pindah sendiri ke pilihan lain.

const BATAS_WAKTU_MS = 90_000;
const MAKS_TOKEN = 4096;

// Kata penanda model non-teks (embedding, gambar, audio, dll.) yang layak dilewati
const KATA_DITOLAK = [
  "embed", "rerank", "tts", "audio", "image", "imagen", "video", "veo",
  "whisper", "guard", "shield", "safety", "ocr", "clip", "riva", "speech", "diffusion", "moderation",
];

interface Penyedia {
  id: string;
  label: string;
  envVar: string;
  baseUrl: string;
  kunci: string;
  gaya: "openai" | "gemini";
  modelKandidat: string[];
  cobaDaftar: boolean; // baca GET /models untuk nama model yang pasti tersedia
}

export class KesalahanAi extends Error {
  butuhKey: boolean;
  kunciDitolak: boolean;
  constructor(pesan: string, butuhKey = false, kunciDitolak = false) {
    super(pesan);
    this.name = "KesalahanAi";
    this.butuhKey = butuhKey;
    this.kunciDitolak = kunciDitolak;
  }
}

interface OpsiGemini {
  sistem?: string; // instruksi sistem
  pengguna: string; // isi prompt utama
  temperature?: number;
}

/** Susun daftar penyedia yang kuncinya tersedia di env */
function bangunPenyedia(): Penyedia[] {
  const daftar: Penyedia[] = [];
  if (process.env.NVIDIA_API_KEY) {
    daftar.push({
      id: "nvidia",
      label: "NVIDIA NIM",
      envVar: "NVIDIA_API_KEY",
      baseUrl: (process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1").replace(/\/$/, ""),
      kunci: process.env.NVIDIA_API_KEY,
      gaya: "openai",
      cobaDaftar: true,
      modelKandidat: [
        "moonshotai/kimi-k3",
        "minimaxai/minimax-m3",
        "nvidia/nemotron-3-ultra-550b-a55b",
        "meta/llama-3.3-70b-instruct",
        "qwen/qwen3-235b-a22b",
        "openai/gpt-oss-120b",
      ],
    });
  }
  if (process.env.OPENCODE_API_KEY) {
    daftar.push({
      id: "opencode",
      label: "OpenCode",
      envVar: "OPENCODE_API_KEY",
      baseUrl: (process.env.OPENCODE_BASE_URL || "https://opencode.ai/zen/v1").replace(/\/$/, ""),
      kunci: process.env.OPENCODE_API_KEY,
      gaya: "openai",
      cobaDaftar: true,
      modelKandidat: [
        "qwen3.6-plus-free",
        "minimax-m3-free",
        "deepseek-v4-flash-free",
        "nemotron-3-ultra-free",
        "mimo-v2.5-free",
        "big-pickle",
      ],
    });
  }
  if (process.env.ZAI_API_KEY) {
    daftar.push({
      id: "zai",
      label: "Z.ai GLM",
      envVar: "ZAI_API_KEY",
      baseUrl: (process.env.ZAI_BASE_URL || "https://api.z.ai/api/paas/v4").replace(/\/$/, ""),
      kunci: process.env.ZAI_API_KEY,
      gaya: "openai",
      cobaDaftar: true,
      modelKandidat: [
        "glm-5.3-flash",
        "glm-5.3",
        "glm-4.7-flash",
        "glm-4.6",
        "glm-5.4",
      ],
    });
  }
  if (process.env.GEMINI_API_KEY) {
    daftar.push({
      id: "gemini",
      label: "Gemini",
      envVar: "GEMINI_API_KEY",
      baseUrl: (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, ""),
      kunci: process.env.GEMINI_API_KEY,
      gaya: "gemini",
      cobaDaftar: true,
      modelKandidat: [
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-4-hydrogen",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
      ],
    });
  }
  // Urutan bisa diubah lewat env AI_URUTAN (mis. "zai,nvidia,opencode,gemini")
  const urutan = (process.env.AI_URUTAN || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (urutan.length > 0) {
    daftar.sort((a, b) => {
      const ia = urutan.indexOf(a.id);
      const ib = urutan.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  return daftar;
}

/** True bila minimal satu kunci API sudah diatur di server */
export function aiTerkonfigurasi(): boolean {
  return Boolean(
    process.env.NVIDIA_API_KEY || process.env.OPENCODE_API_KEY || process.env.ZAI_API_KEY || process.env.GEMINI_API_KEY
  );
}

let sambunganAktif: { p: Penyedia; model: string } | null = null;

/** Nama penyedia:model yang sedang aktif (untuk ditampilkan di UI) */
export function namaModel(): string {
  return sambunganAktif ? `${sambunganAktif.p.id}:${sambunganAktif.model}` : "otomatis";
}

/** fetch dengan batas waktu; gagal jaringan dilempar sebagai KesalahanAi */
async function fetchDenganBatas(url: string, init: RequestInit, pesanGagal: string): Promise<Response> {
  const kontroler = new AbortController();
  const timer = setTimeout(() => kontroler.abort(), BATAS_WAKTU_MS);
  try {
    return await fetch(url, { ...init, signal: kontroler.signal });
  } catch {
    throw new KesalahanAi(pesanGagal);
  } finally {
    clearTimeout(timer);
  }
}

/** Baca daftar model yang tersedia dari penyedia; gagal -> pakai kandidat bawaan */
async function susunKandidat(p: Penyedia): Promise<string[]> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    let url = `${p.baseUrl}/models`;
    if (p.gaya === "openai") {
      headers.Authorization = `Bearer ${p.kunci}`;
    } else {
      url += `?key=${encodeURIComponent(p.kunci)}&pageSize=100`;
    }
    const res = await fetchDenganBatas(url, { headers }, `${p.label}: tidak dapat membaca daftar model.`);
    if (!res.ok) return p.modelKandidat;
    const data = await res.json();
    let ids: string[] = [];
    if (p.gaya === "gemini") {
      const daftar = (data?.models ?? []) as { name?: string; supportedGenerationMethods?: string[] }[];
      ids = daftar
        .filter((m) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
        .map((m) => String(m.name ?? "").replace(/^models\//, ""));
    } else {
      const daftar = (data?.data ?? []) as { id?: string }[];
      ids = daftar.map((m) => String(m?.id ?? ""));
    }
    const bersih = ids.filter((n) => n && !KATA_DITOLAK.some((k) => n.toLowerCase().includes(k)));
    if (bersih.length === 0) return p.modelKandidat;
    const prioritas = p.modelKandidat.filter((m) => bersih.includes(m));
    const sisa = bersih.filter((m) => !p.modelKandidat.includes(m));
    return [...prioritas, ...sisa].slice(0, 12);
  } catch {
    return p.modelKandidat;
  }
}

/** Satu permintaan ke penyedia format OpenAI */
async function mintaOpenai(p: Penyedia, model: string, opsi: OpsiGemini, pakaiEkstra: boolean): Promise<Response> {
  const pesan: { role: string; content: string }[] = [];
  if (opsi.sistem) pesan.push({ role: "system", content: opsi.sistem });
  pesan.push({ role: "user", content: opsi.pengguna });

  const isi: Record<string, unknown> = {
    model,
    messages: pesan,
    temperature: opsi.temperature ?? 0.4,
    max_tokens: MAKS_TOKEN,
  };
  const kecil = model.toLowerCase();
  if (pakaiEkstra && kecil.includes("nemotron")) isi.chat_template_kwargs = { thinking: false };
  if (pakaiEkstra && kecil.includes("gpt-oss")) isi.reasoning_effort = "low";

  return fetchDenganBatas(
    `${p.baseUrl}/chat/completions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.kunci}` },
      body: JSON.stringify(isi),
    },
    `Tidak dapat menghubungi ${p.label}. Periksa koneksi server atau coba lagi.`
  );
}

/** Satu permintaan ke Gemini (format asli Gemini) */
async function mintaGemini(p: Penyedia, model: string, opsi: OpsiGemini): Promise<Response> {
  const generationConfig: Record<string, unknown> = { temperature: opsi.temperature ?? 0.4 };
  if (model.includes("2.5") && model.includes("flash")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }
  const isi: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: opsi.pengguna }] }],
    generationConfig,
  };
  if (opsi.sistem) isi.systemInstruction = { parts: [{ text: opsi.sistem }] };

  return fetchDenganBatas(
    `${p.baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(p.kunci)}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) },
    `Tidak dapat menghubungi ${p.label}. Periksa koneksi server atau coba lagi.`
  );
}

/** Baca pesan galat dari badan respons */
async function pesanGalat(res: Response): Promise<string> {
  try {
    const j = await res.json();
    return String(j?.error?.message ?? j?.message ?? j?.detail ?? "");
  } catch {
    return "";
  }
}

function bersihkanTeks(t: string): string {
  return t.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

function teksDariOpenai(data: unknown): string {
  const d = data as { choices?: { message?: { content?: unknown; reasoning_content?: unknown } }[] } | null;
  const m = d?.choices?.[0]?.message;
  let teks = "";
  const c = m?.content;
  if (typeof c === "string") teks = c;
  else if (Array.isArray(c)) {
    teks = (c as { text?: unknown }[])
      .map((x) => (typeof x === "string" ? x : typeof x?.text === "string" ? x.text : ""))
      .join("");
  }
  if (!teks && typeof m?.reasoning_content === "string") teks = m.reasoning_content as string;
  return bersihkanTeks(teks);
}

function teksDariGemini(data: unknown): string {
  const d = data as { candidates?: { content?: { parts?: { text?: string }[] } }[] } | null;
  const teks = (d?.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  return bersihkanTeks(teks);
}

/** Kelola status HTTP jadi KesalahanAi yang mudah dibaca */
async function periksaStatus(p: Penyedia, model: string, res: Response): Promise<void> {
  if (res.ok) return;
  const pesan = await pesanGalat(res);
  const kunciSalah =
    res.status === 401 ||
    res.status === 403 ||
    (res.status === 400 && /api key|unauthorized/i.test(pesan));
  if (kunciSalah) {
    throw new KesalahanAi(`${p.label}: kunci API ditolak. Periksa nilai ${p.envVar} di Vercel.`, true, true);
  }
  if (res.status === 404) {
    throw new KesalahanAi(`${p.label}: model "${model}" tidak tersedia untuk kunci ini.`);
  }
  if (res.status === 429) {
    throw new KesalahanAi(`${p.label}: kuota model "${model}" habis atau terlalu sering.`);
  }
  if (res.status >= 500) {
    throw new KesalahanAi(`${p.label}: server sibuk (HTTP ${res.status}).`);
  }
  throw new KesalahanAi(`${p.label} menolak permintaan "${model}" (HTTP ${res.status})${pesan ? `: ${pesan}` : ""}.`);
}

/** Coba satu kombinasi penyedia+model; kembalikan teks atau lempar KesalahanAi */
async function cobaSatu(p: Penyedia, model: string, opsi: OpsiGemini): Promise<string> {
  let res: Response;
  if (p.gaya === "openai") {
    res = await mintaOpenai(p, model, opsi, true);
    if (!res.ok) {
      const pesan = await pesanGalat(res).catch(() => "");
      if (res.status === 400 && /unrecognized|unknown|unexpected|extra|not allowed|invalid (field|parameter)/i.test(pesan)) {
        // bidang opsional ditolak server -> ulangi tanpa bidang ekstra
        res = await mintaOpenai(p, model, opsi, false);
      }
    }
    await periksaStatus(p, model, res);
    const data = await res.json();
    const teks = teksDariOpenai(data);
    if (!teks) throw new KesalahanAi(`${p.label} (${model}) tidak mengembalikan jawaban.`);
    return teks;
  }
  res = await mintaGemini(p, model, opsi);
  await periksaStatus(p, model, res);
  const data = await res.json();
  const teks = teksDariGemini(data);
  if (!teks) throw new KesalahanAi(`${p.label} (${model}) tidak mengembalikan jawaban.`);
  return teks;
}

function pesanKesalahan(e: unknown): string {
  return e instanceof KesalahanAi ? e.message : String(e);
}

/** Panggil AI dan kembalikan teks jawaban.
 *  Telusuri penyedia -> kandidat model -> penyedia berikutnya sampai berhasil. */
export async function panggilGemini(opsi: OpsiGemini): Promise<string> {
  const penyedia = bangunPenyedia();
  if (penyedia.length === 0) {
    throw new KesalahanAi(
      "Fitur AI belum dikonfigurasi. Isi salah satu kunci di Vercel (ZAI_API_KEY / NVIDIA_API_KEY / OPENCODE_API_KEY / GEMINI_API_KEY) lalu Redeploy.",
      true
    );
  }

  const catatan: string[] = [];
  let adaKunciDitolak = false;

  // 1) Pakai kombinasi yang sudah terbukti bila ada; bila gagal, cari ulang
  if (sambunganAktif) {
    try {
      return await cobaSatu(sambunganAktif.p, sambunganAktif.model, opsi);
    } catch (e) {
      catatan.push(`${sambunganAktif.p.label}/${sambunganAktif.model}: ${pesanKesalahan(e)}`);
      sambunganAktif = null;
    }
  }

  // 2) Telusuri semua penyedia dan semua kandidat modelnya
  for (const p of penyedia) {
    const kandidat = await susunKandidat(p);
    for (const model of kandidat) {
      try {
        const teks = await cobaSatu(p, model, opsi);
        sambunganAktif = { p, model }; // ingat pemenang
        return teks;
      } catch (e) {
        if (!(e instanceof KesalahanAi)) throw e;
        catatan.push(`${p.label}/${model}: ${e.message}`);
        if (e.kunciDitolak) {
          adaKunciDitolak = true;
          break; // kunci penyedia ini ditolak -> lanjut penyedia berikutnya
        }
      }
    }
  }

  // 3) Semua kombinasi gagal
  const rincian = catatan.slice(-4).join(" | ");
  throw new KesalahanAi(
    `Semua penyedia AI gagal dipakai. Rincian terakhir: ${rincian || "tidak ada detail"}`,
    adaKunciDitolak
  );
}
