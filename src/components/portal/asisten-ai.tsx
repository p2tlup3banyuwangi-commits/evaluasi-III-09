"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  AlertCircle,
  Bot,
  Copy,
  Download,
  FileText,
  History,
  Loader2,
  MessageCircleQuestion,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { NAMA_BULAN } from "@/lib/format";
import { LaporanRingkas } from "@/lib/types";

const KUNCI_RIWAYAT = "tul09-ai-riwayat";

interface EntriRiwayat {
  id: number;
  periode: string;
  waktu: string;
  teks: string;
}

interface PesanChat {
  peran: "user" | "ai";
  teks: string;
}

interface AsistenAiProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  laporanList: LaporanRingkas[];
}

function bacaRiwayat(): EntriRiwayat[] {
  try {
    const raw = localStorage.getItem(KUNCI_RIWAYAT);
    return raw ? (JSON.parse(raw) as EntriRiwayat[]) : [];
  } catch {
    return [];
  }
}

function simpanRiwayat(list: EntriRiwayat[]) {
  try {
    localStorage.setItem(KUNCI_RIWAYAT, JSON.stringify(list.slice(0, 30)));
  } catch {
    /* penyimpanan penuh — abaikan */
  }
}

const SARAN = [
  "Berapa total pendapatan bulan ini?",
  "Golongan mana kontributor terbesar?",
  "Bandingkan prabayar dan pascabayar.",
  "Bagaimana capaian target?",
  "Bagaimana hasil rekonsiliasi EIS?",
];

export function AsistenAi({ open, onOpenChange, laporanList }: AsistenAiProps) {
  const [tab, setTab] = useState("narasi");
  const [idPeriode, setIdPeriode] = useState<string>("");
  const [memuatNarasi, setMemuatNarasi] = useState(false);
  const [narasi, setNarasi] = useState("");
  const [narasiPeriode, setNarasiPeriode] = useState("");
  const [galat, setGalat] = useState<{ pesan: string; butuhKey: boolean } | null>(null);
  const [chat, setChat] = useState<PesanChat[]>([]);
  const [masukan, setMasukan] = useState("");
  const [memuatChat, setMemuatChat] = useState(false);
  const [riwayat, setRiwayat] = useState<EntriRiwayat[]>([]);
  const ujungChat = useRef<HTMLDivElement>(null);

  const terpilih = laporanList.find((l) => l.id === idPeriode) ?? laporanList[0] ?? null;

  useEffect(() => {
    if (open) {
      setRiwayat(bacaRiwayat());
      setGalat(null);
    }
  }, [open]);

  useEffect(() => {
    if (open && !idPeriode && laporanList.length > 0) {
      setIdPeriode(laporanList[0].id);
    }
  }, [open, idPeriode, laporanList]);

  useEffect(() => {
    ujungChat.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat, memuatChat]);

  function keteranganGalat(data: { error?: string; butuhKey?: boolean }, status: number) {
    setGalat({
      pesan: data.error || `Permintaan gagal (HTTP ${status}).`,
      butuhKey: Boolean(data.butuhKey) || status === 503,
    });
  }

  async function buatNarasi() {
    if (!terpilih) return;
    setMemuatNarasi(true);
    setGalat(null);
    setNarasi("");
    try {
      const res = await fetch("/api/ai/narasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulan: terpilih.bulan, tahun: terpilih.tahun }),
      });
      const data = await res.json();
      if (!res.ok) {
        keteranganGalat(data, res.status);
        return;
      }
      setNarasi(String(data.narasi ?? ""));
      setNarasiPeriode(String(data.periode ?? ""));
      const entri: EntriRiwayat = {
        id: Date.now(),
        periode: String(data.periode ?? ""),
        waktu: new Date().toISOString(),
        teks: String(data.narasi ?? ""),
      };
      const baru = [entri, ...bacaRiwayat()];
      setRiwayat(baru);
      simpanRiwayat(baru);
      toast.success("Narasi evaluasi selesai dibuat.");
    } catch {
      setGalat({ pesan: "Koneksi ke server terputus. Coba lagi.", butuhKey: false });
    } finally {
      setMemuatNarasi(false);
    }
  }

  async function kirimPesan(teks?: string) {
    const isi = (teks ?? masukan).trim();
    if (!isi || !terpilih || memuatChat) return;
    const baru = [...chat, { peran: "user" as const, teks: isi }];
    setChat(baru);
    setMasukan("");
    setMemuatChat(true);
    setGalat(null);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pesan: isi,
          bulan: terpilih.bulan,
          tahun: terpilih.tahun,
          riwayat: baru.slice(-6).map((p) => ({ peran: p.peran === "user" ? "user" : "ai", teks: p.teks })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        keteranganGalat(data, res.status);
        setChat((c) => c.slice(0, -1)); // tarik kembali pesan gagal
        return;
      }
      setChat((c) => [...c, { peran: "ai", teks: String(data.jawaban ?? "") }]);
    } catch {
      setGalat({ pesan: "Koneksi ke server terputus. Coba lagi.", butuhKey: false });
      setChat((c) => c.slice(0, -1));
    } finally {
      setMemuatChat(false);
    }
  }

  async function salin(teks: string, judul: string) {
    try {
      await navigator.clipboard.writeText(teks);
      toast.success(`${judul} disalin ke papan klip.`);
    } catch {
      toast.error("Peramban menolak akses papan klip.");
    }
  }

  function unduhTxt() {
    if (!narasi) return;
    const blob = new Blob([narasi], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `narasi-evaluasi-TUL-III-09-${narasiPeriode.replace(/\s+/g, "-").toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Berkas narasi diunduh.");
  }

  function hapusRiwayat(id: number) {
    const baru = riwayat.filter((r) => r.id !== id);
    setRiwayat(baru);
    simpanRiwayat(baru);
  }

  function hapusSemuaRiwayat() {
    setRiwayat([]);
    simpanRiwayat([]);
    toast.success("Riwayat narasi dihapus.");
  }

  const blokBantuanKunci = galat?.butuhKey && (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-900">
      <p className="font-semibold">Pasang kunci AI (sekali saja, cukup satu):</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5">
        <li>
          Buat kunci di salah satu layanan: <span className="font-mono">z.ai</span> (GLM),{" "}
          <span className="font-mono">build.nvidia.com</span> (NVIDIA), atau{" "}
          <span className="font-mono">opencode.ai</span> (OpenCode).
        </li>
        <li>
          Vercel &gt; proyek Anda &gt; <b>Settings</b> &gt; <b>Environment Variables</b> &gt; tambah{" "}
          <span className="font-mono">ZAI_API_KEY</span> / <span className="font-mono">NVIDIA_API_KEY</span> /{" "}
          <span className="font-mono">OPENCODE_API_KEY</span> sesuai kunci yang Anda punya.
        </li>
        <li>
          Tab <b>Deployments</b> &gt; deployment teratas &gt; <b>Redeploy</b>.
        </li>
      </ol>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl lg:max-w-4xl">
        {/* Kepala dialog */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0b1b34] via-[#0f172a] to-[#133072] px-5 py-4 text-white">
          <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-[#FFD400]/15 blur-2xl" />
          <DialogHeader className="relative">
            <DialogTitle className="flex items-center gap-2.5 text-base sm:text-lg">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFD400]">
                <Sparkles className="h-5 w-5 text-[#0f172a]" />
              </span>
              Asisten AI Evaluasi
              <Badge className="border-white/20 bg-white/10 text-[11px] font-medium text-[#FFD400] hover:bg-white/10">
                Multi-AI
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-300 sm:text-sm">
              Narasi evaluasi resmi, ringkasan, dan tanya-jawab data — disusun dari angka laporan Anda.
            </DialogDescription>
          </DialogHeader>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
          {/* Bilah periode + tab */}
          <div className="flex flex-col gap-3 border-b bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="grid w-full grid-cols-3 sm:w-auto">
              <TabsTrigger value="narasi" className="gap-1 text-xs sm:text-sm">
                <FileText className="h-3.5 w-3.5" /> Narasi
              </TabsTrigger>
              <TabsTrigger value="chat" className="gap-1 text-xs sm:text-sm">
                <MessageCircleQuestion className="h-3.5 w-3.5" /> Tanya Data
              </TabsTrigger>
              <TabsTrigger value="riwayat" className="gap-1 text-xs sm:text-sm">
                <History className="h-3.5 w-3.5" /> Riwayat
                {riwayat.length > 0 && (
                  <span className="ml-1 rounded-full bg-[#FFD400] px-1.5 text-[10px] font-bold text-[#0f172a]">
                    {riwayat.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Periode data:</span>
            <Select value={idPeriode} onValueChange={setIdPeriode}>
              <SelectTrigger className="w-[170px] bg-white" size="sm">
                <SelectValue placeholder="Pilih periode" />
              </SelectTrigger>
              <SelectContent>
                {laporanList.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {NAMA_BULAN[l.bulan - 1]} {l.tahun}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          </div>

          {/* Isi tab */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {/* ===== NARASI ===== */}
          <TabsContent value="narasi" className="mt-0 space-y-3">
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              AI menyusun narasi evaluasi gaya laporan resmi (Pendahuluan, Capaian, Analisis, Validasi,
              Kesimpulan &amp; Rekomendasi) dari data {terpilih ? `${NAMA_BULAN[terpilih.bulan - 1]} ${terpilih.tahun}` : "periode terpilih"}.
              Hasil tersimpan otomatis di tab Riwayat.
            </p>
            <Button
              onClick={buatNarasi}
              disabled={memuatNarasi || !terpilih}
              className="bg-gradient-to-r from-[#b78900] to-[#d4a017] font-semibold text-white shadow-md transition hover:opacity-90"
            >
              {memuatNarasi ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Menyusun narasi... (10-20 detik)
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Buat Narasi Evaluasi
                </>
              )}
            </Button>

            {galat && (
              <div className="space-y-2">
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {galat.pesan}
                </div>
                {blokBantuanKunci}
              </div>
            )}

            {narasi && (
              <div className="space-y-2">
                <div className="max-h-[42vh] overflow-y-auto whitespace-pre-wrap rounded-xl border bg-slate-50 p-4 text-[13.5px] leading-relaxed text-slate-800">
                  {narasi}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => salin(narasi, "Narasi")}>
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Salin
                  </Button>
                  <Button variant="outline" size="sm" onClick={unduhTxt}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Unduh .txt
                  </Button>
                  {narasiPeriode && (
                    <Badge variant="outline" className="text-[11px]">
                      {narasiPeriode}
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ===== TANYA DATA ===== */}
          <TabsContent value="chat" className="mt-0 flex h-[52vh] flex-col gap-3">
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-xl border bg-slate-50/60 p-3">
              {chat.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD400]/20">
                    <Bot className="h-6 w-6 text-[#8a6d00]" />
                  </div>
                  <p className="max-w-sm text-[13px] text-muted-foreground">
                    Ajukan pertanyaan tentang data periode terpilih. Jawaban diambil dari angka laporan yang tersimpan.
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {SARAN.map((s) => (
                      <button
                        key={s}
                        onClick={() => kirimPesan(s)}
                        className="rounded-full border bg-white px-3 py-1 text-xs text-slate-600 transition hover:border-[#FFD400] hover:bg-[#FFD400]/10 hover:text-slate-900"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {chat.map((p, i) => (
                <div key={i} className={`flex items-start gap-2 ${p.peran === "user" ? "justify-end" : ""}`}>
                  {p.peran === "ai" && (
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0f172a]">
                      <Bot className="h-4 w-4 text-[#FFD400]" />
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      p.peran === "user"
                        ? "rounded-br-sm bg-[#0f172a] text-white"
                        : "rounded-bl-sm border bg-white text-slate-800"
                    }`}
                  >
                    {p.teks}
                  </div>
                  {p.peran === "user" && (
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFD400]">
                      <User className="h-4 w-4 text-[#0f172a]" />
                    </span>
                  )}
                </div>
              ))}
              {memuatChat && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f172a]">
                    <Bot className="h-4 w-4 text-[#FFD400]" />
                  </span>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Asisten sedang membaca data...
                </div>
              )}
              <div ref={ujungChat} />
            </div>

            {galat && (
              <div className="space-y-2">
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {galat.pesan}
                </div>
                {blokBantuanKunci}
              </div>
            )}

            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                kirimPesan();
              }}
            >
              <input
                value={masukan}
                onChange={(e) => setMasukan(e.target.value)}
                placeholder="Tulis pertanyaan tentang data..."
                className="h-11 flex-1 rounded-xl border bg-white px-4 text-sm outline-none transition focus:border-[#d4a017] focus:ring-2 focus:ring-[#FFD400]/30"
                maxLength={1000}
              />
              <Button
                type="submit"
                disabled={!masukan.trim() || memuatChat}
                className="h-11 bg-[#0f172a] px-4 hover:bg-[#1e293b]"
              >
                {memuatChat ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          </TabsContent>

          {/* ===== RIWAYAT ===== */}
          <TabsContent value="riwayat" className="mt-0 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-muted-foreground">
                Narasi tersimpan di peramban ini (maksimal 30 terakhir).
              </p>
              {riwayat.length > 0 && (
                <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50" onClick={hapusSemuaRiwayat}>
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Hapus Semua
                </Button>
              )}
            </div>
            {riwayat.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                Belum ada narasi tersimpan. Buat narasi di tab <b>Narasi</b> — hasilnya otomatis masuk ke sini.
              </div>
            ) : (
              <ul className="space-y-2">
                {riwayat.map((r) => (
                  <li key={r.id} className="rounded-xl border bg-white p-3 shadow-sm transition hover:shadow-md">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          Evaluasi {r.periode || "-"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(r.waktu).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          · {r.teks.length.toLocaleString("id-ID")} karakter
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => salin(r.teks, "Narasi")}>
                          <Copy className="mr-1.5 h-3.5 w-3.5" /> Salin
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => hapusRiwayat(r.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{r.teks}</p>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          </div>
        </Tabs>

        {/* Kaki dialog */}
        <div className="border-t bg-slate-50/70 px-5 py-2.5">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Hanya angka agregat unit yang dikirim ke layanan AI — tidak ada data pelanggan individual. Periksa kembali
            angka penting sebelum dipakai dalam dokumen resmi.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
