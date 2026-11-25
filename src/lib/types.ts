export interface LaporanBaris {
  id: string;
  laporanId: string;
  golongan: string;
  jumlahPelanggan: number | null;
  lembarRekening: number | null;
  nilaiRekening: number;
  uangSusulan: number | null;
  urutan: number;
  keterangan?: string | null;
}

export interface Laporan {
  id: string;
  judul: string;
  bulan: number;
  tahun: number;
  namaFile: string;
  catatan?: string | null;
  uploadedAt: string;
  baris: LaporanBaris[];
}

export interface ParsedRow {
  golongan: string;
  jumlahPelanggan: number | null;
  lembarRekening: number | null;
  nilaiRekening: number;
  uangSusulan: number | null;
  keterangan?: string;
}

export interface ParseResult {
  rows: ParsedRow[];
  headers: string[];
  headerRowIndex: number;
  sheetName: string;
  sheetNames: string[];
  suggestedMonth: number;
  suggestedYear: number;
  totalNilai: number;
  warnings: string[];
}
