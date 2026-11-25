import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { parseIII09 } from "@/lib/parse-iii09";

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Hanya admin yang dapat mengupload laporan." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File Excel tidak ditemukan." }, { status: 400 });
    }
    if (!/\.(xlsx|xls|xlsm|csv)$/i.test(file.name)) {
      return NextResponse.json({ error: "Format file harus .xlsx, .xls, atau .csv" }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Ukuran file maksimal 10 MB." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = parseIII09(buffer, file.name);
    return NextResponse.json({ ok: true, namaFile: file.name, ...result });
  } catch (err) {
    console.error("Preview parse error:", err);
    return NextResponse.json(
      { error: "Gagal membaca file Excel. Pastikan file tidak rusak dan terproteksi password." },
      { status: 400 }
    );
  }
}
