import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { ringkasanSimpel } from "@/lib/simpel-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** GET — baca data real-time dari SIMPEL-S (https://194.233.74.59):
 *  rekap susut per wilayah, neraca energi, tren bulanan, susut per ULP.
 *  Data di-cache server 5 menit supaya server SIMPEL-S tidak dibebani. */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const data = await ringkasanSimpel();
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
