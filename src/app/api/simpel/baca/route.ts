import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { ringkasanSimpel } from "@/lib/simpel-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** GET ?bulan=&tahun=&paksa=1 — baca data real-time dari SIMPEL-S
 *  (https://194.233.74.59) untuk periode terpilih: rekap susut per wilayah
 *  (dengan & tanpa EMIN), neraca energi, tren bulanan, susut per ULP.
 *  Tanpa param = bulan terakhir yang ada datanya. paksa=1 (tombol Perbarui):
 *  cache 5 menit diabaikan, data diambil langsung dari SIMPEL-S. */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  let bulan: number | undefined;
  let tahun: number | undefined;
  let paksa = false;
  try {
    const q = request.nextUrl.searchParams;
    const b = Number(q.get("bulan"));
    const t = Number(q.get("tahun"));
    if (b >= 1 && b <= 12) bulan = b;
    if (t >= 2000 && t <= 2100) tahun = t;
    paksa = q.get("paksa") === "1" || q.get("paksa") === "true";
  } catch {
    /* pakai default */
  }

  try {
    const data = await ringkasanSimpel({ bulan, tahun, paksa });
    if (!data) {
      return NextResponse.json(
        {
          error:
            "Gagal membaca SIMPEL-S dari server (server tidak terjangkau atau kredensial SIMPEL_USER/SIMPEL_PASSWORD belum diatur di env).",
        },
        { status: 502 }
      );
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca data SIMPEL-S. Coba lagi beberapa saat." },
      { status: 500 }
    );
  }
}
