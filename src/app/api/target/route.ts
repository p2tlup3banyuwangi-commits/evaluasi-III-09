import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest, isAdminRequest } from "@/lib/auth";

/** GET semua target: tanpa parameter = semua tahun; ?tahun=2026 = satu tahun */
export async function GET(request: NextRequest) {
  if (!getSesiRequest(request)) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const tahunParam = request.nextUrl.searchParams.get("tahun");
  if (!tahunParam) {
    const targets = await db.target.findMany({
      orderBy: [{ tahun: "desc" }, { bulan: "asc" }],
    });
    return NextResponse.json({ targets });
  }
  const tahun = Number(tahunParam);
  const targets = await db.target.findMany({
    where: { tahun: isNaN(tahun) ? new Date().getFullYear() : tahun },
    orderBy: { bulan: "asc" },
  });
  return NextResponse.json({ targets });
}

interface TargetBody {
  tahun: number;
  targets: { bulan: number; nilai: number }[];
}

/** POST simpan target untuk satu tahun (upsert per bulan) */
export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Hanya admin yang dapat mengatur target." }, { status: 401 });
  }

  let body: TargetBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const tahun = Math.round(Number(body.tahun));
  if (isNaN(tahun) || tahun < 2000 || tahun > 2100 || !Array.isArray(body.targets)) {
    return NextResponse.json({ error: "Tahun dan daftar target wajib benar." }, { status: 400 });
  }

  await db.$transaction(async (tx) => {
    for (const t of body.targets) {
      const bulan = Math.round(Number(t.bulan));
      const nilai = Number(t.nilai);
      if (bulan < 1 || bulan > 12 || isNaN(nilai)) continue;
      if (nilai <= 0) {
        await tx.target.deleteMany({ where: { bulan, tahun } });
        continue;
      }
      await tx.target.upsert({
        where: { bulan_tahun: { bulan, tahun } },
        update: { nilai },
        create: { bulan, tahun, nilai },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
