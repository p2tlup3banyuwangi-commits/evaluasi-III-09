import { NextRequest, NextResponse } from "next/server";
import { getSesiRequest } from "@/lib/auth";
import { parseFiles } from "@/lib/parse-ap2t";
import { db } from "@/lib/db";

export const maxDuration = 60;

/** POST parse file Excel yang diunggah, tanpa menyimpan. Login (admin/ULP) required.
 *  Balasan: groups (laporan AP2T terbaca) + eisLepas (file EIS yang tidak
 *  berpasangan di batch ini — lengkap dengan status apakah laporan periode
 *  sama sudah tersimpan di database, sehingga EIS bisa dilampirkan). */
export async function POST(request: NextRequest) {
  if (!getSesiRequest(request)) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu untuk mengunggah laporan." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: "Tidak ada file yang dipilih." }, { status: 400 });
  }
  const MAX = 10 * 1024 * 1024;
  const buffers: { name: string; buffer: Buffer }[] = [];
  for (const f of files) {
    const nama = f.name.toLowerCase();
    if (!nama.endsWith(".xls") && !nama.endsWith(".xlsx")) {
      return NextResponse.json({ error: `File "${f.name}" bukan format Excel (.xls/.xlsx).` }, { status: 400 });
    }
    if (f.size > MAX) {
      return NextResponse.json({ error: `File "${f.name}" melebihi batas 10 MB.` }, { status: 400 });
    }
    buffers.push({ name: f.name, buffer: Buffer.from(await f.arrayBuffer()) });
  }

  const { groups, eisLepas } = parseFiles(buffers);

  // Untuk tiap EIS lepas: cek apakah laporan periode sama sudah ada di database
  // (EIS bisa langsung dilampirkan ke laporan itu). Bila tahun tidak terbaca dari
  // nama file (mis. "nov.xls"), cari laporan bulan sama tahun terbaru.
  const eisLepasInfo = await Promise.all(
    eisLepas.map(async (e) => {
      if (e.bulan === null) {
        return { ...e, adaLaporan: false, unitLaporan: null as string | null };
      }
      const laporan = await db.laporan.findFirst({
        where: e.tahun === null ? { bulan: e.bulan } : { bulan: e.bulan, tahun: e.tahun },
        select: { unit: true, tahun: true, eis: { select: { id: true } } },
        orderBy: [{ tahun: "desc" }, { uploadedAt: "desc" }],
      });
      return {
        ...e,
        tahun: laporan?.tahun ?? e.tahun,
        adaLaporan: Boolean(laporan),
        unitLaporan: laporan?.unit ?? null,
      };
    })
  );

  return NextResponse.json({ groups, eisLepas: eisLepasInfo, jumlahFile: files.length });
}
