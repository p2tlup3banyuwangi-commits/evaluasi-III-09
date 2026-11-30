import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSesiRequest } from "@/lib/auth";
import { pastikanSeedKinerja, ambilKinerja } from "@/lib/kinerja";

/** GET seluruh unit kinerja + evaluasi per bulan (?bulan=1..12, bawaan bulan berjalan) */
export async function GET(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const bulanParam = Number(request.nextUrl.searchParams.get("bulan"));
  const bulan =
    bulanParam >= 1 && bulanParam <= 12 ? bulanParam : Math.min(12, new Date().getMonth() + 1);

  try {
    await pastikanSeedKinerja();
  } catch {
    return NextResponse.json(
      { error: "Database belum siap. Jalankan prisma db push terlebih dahulu." },
      { status: 503 }
    );
  }

  const units = await ambilKinerja(bulan);
  return NextResponse.json({ bulan, units });
}

interface SimpanBody {
  unitKode?: string;
  bulan?: number;
  jenis?: "realisasi" | "target";
  items?: { kpiId: string; nilai: number | null }[];
}

/** POST simpan realisasi atau target satu unit untuk satu bulan (UP3 = bypass semua unit) */
export async function POST(request: NextRequest) {
  const sesi = getSesiRequest(request);
  if (!sesi) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const user = await db.user.findUnique({ where: { id: sesi.userId } });
  if (!user || !user.aktif) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  let body: SimpanBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const bulan = Math.round(Number(body.bulan));
  const jenis = body.jenis === "target" ? "target" : "realisasi";
  if (!(bulan >= 1 && bulan <= 12) || !body.unitKode || !Array.isArray(body.items)) {
    return NextResponse.json({ error: "Unit, bulan (1-12) dan daftar nilai wajib diisi." }, { status: 400 });
  }

  const unit = await db.kinerjaUnit.findUnique({ where: { kode: body.unitKode } });
  if (!unit) {
    return NextResponse.json({ error: "Unit tidak ditemukan." }, { status: 404 });
  }

  // Kewenangan: ADMIN/UP3 boleh semua unit (bypass); ULP hanya unitnya sendiri
  const boleh =
    user.role === "ADMIN" ||
    user.role === "UP3" ||
    (user.ulp ?? "").trim().toUpperCase() === unit.nama.trim().toUpperCase();
  if (!boleh) {
    return NextResponse.json(
      { error: `Anda hanya berwenang mengubah data ${user.ulp ?? "unit Anda"}.` },
      { status: 403 }
    );
  }

  const ids = body.items.map((i) => i.kpiId);
  const kpiValid = await db.kinerjaKpi.findMany({
    where: { id: { in: ids }, unitId: unit.id },
    select: { id: true },
  });
  const setValid = new Set(kpiValid.map((k) => k.id));

  let tersimpan = 0;
  await db.$transaction(async (tx) => {
    for (const item of body.items!) {
      if (!setValid.has(item.kpiId)) continue;
      if (jenis === "target") {
        const kpi = await tx.kinerjaKpi.findUnique({ where: { id: item.kpiId } });
        if (!kpi) continue;
        const arr = Array.isArray(kpi.targetBulan)
          ? [...(kpi.targetBulan as (number | null)[])]
          : new Array(12).fill(null);
        while (arr.length < 12) arr.push(null);
        arr[bulan - 1] = typeof item.nilai === "number" && isFinite(item.nilai) ? item.nilai : null;
        await tx.kinerjaKpi.update({ where: { id: item.kpiId }, data: { targetBulan: arr } });
        tersimpan += 1;
      } else {
        if (typeof item.nilai === "number" && isFinite(item.nilai)) {
          await tx.kinerjaRealisasi.upsert({
            where: { kpiId_bulan: { kpiId: item.kpiId, bulan } },
            update: { nilai: item.nilai, oleh: user.nama, updatedAt: new Date() },
            create: { kpiId: item.kpiId, bulan, nilai: item.nilai, oleh: user.nama },
          });
          tersimpan += 1;
        } else {
          await tx.kinerjaRealisasi.deleteMany({ where: { kpiId: item.kpiId, bulan } });
        }
      }
    }
  });

  return NextResponse.json({ ok: true, tersimpan, jenis, bulan, unit: unit.nama });
}
