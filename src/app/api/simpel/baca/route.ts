import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { ringkasanSimpel } from "@/lib/simpel-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** GET ?bulan=&tahun= — baca data real-time dari SIMPEL-S (https://194.233.74.59)
 *  untuk periode terpilih: rekap susut per wilayah, neraca energi, tren bulanan,
 *  susut per ULP. Tanpa param = bulan terakhir yang ada datanya.
 *  Data di-cache server 5 menit supaya server SIMPEL-S tidak dibebani. */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  let bulan: number | undefined;
  let tahun: number | undefined;
  try {
    const q = request.nextUrl.searchParams;
    const b = Number(q.get("bulan"));
    const t = Number(q.get("tahun"));
    if (b >= 1 && b <= 12) bulan = b;
    if (t >= 2000 && t <= 2100) tahun = t;
  } catch {
    /* pakai default */
  }

  try {
    const data = await ringkasanSimpel({ bulan, tahun });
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
