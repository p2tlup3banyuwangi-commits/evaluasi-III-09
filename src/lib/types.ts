// Tipe data bersama untuk Dashboard Evaluasi TUL III-09 (AP2T Versi Pusat)

export type JenisBagian = "LPB" | "PASCA" | "TOTAL";
export type TipeLap = "LAP1" | "LAP2";

/** Baris golongan tarif hasil parsing Laporan 1 / Laporan 2 */
export interface BarisAp2t {
  label: string;
  kategori: string | null; // S | R | B | I | P | T | C | L
  jenisBaris: "detail" | "subtotal" | "total";
  urutan: number;
  // Laporan 1 (mutlak)
  pelanggan?: number;
  daya?: number;
  kwh?: number;
  kwhLwbp?: number;
  kwhWbp?: number;
  kvarh?: number;
  biayaBeban?: number;
  biayaKwh?: number;
  biayaKvarh?: number;
  ttlb?: number;
  jumlah?: number;
  // Laporan 2 (rata-rata)
  vaPerPel?: number;
  kwhPerPel?: number;
  rpPerKwh?: number;
  jamNyala?: number;
  // Laporan 2 (kumulatif s/d akhir bulan)
  kwhYtd?: number;
  kvarhYtd?: number;
  bebanYtd?: number;
  kwhBiayaYtd?: number;
  kvarhBiayaYtd?: number;
  ttlbYtd?: number;
  jumlahYtd?: number;
  rpPerKwhYtd?: number;
}

export interface BagianAp2t {
  jenis: JenisBagian;
  tipe: TipeLap;
  sumber: "upload" | "hitung";
  baris: BarisAp2t[];
}

export interface EisBarisParsed {
  nomor: number;
  keterangan: string;
  seksi: string; // PENETAPAN | PENGURANGAN | REKONSILIASI | CATATAN_LPB
  jmlPlg?: number;
  jmlDaya?: number;
  jmlKwh?: number;
  kelBkvarh?: number;
  rpBeban?: number;
  rpKwh?: number;
  rpKvarh?: number;
  rpPtl?: number;
}

export interface EisParsed {
  namaFile: string;
  iii07NormalPlg?: number;
  iii07NormalTot?: number;
  subTotal1Plg?: number;
  subTotal1Kwh?: number;
  subTotal1Tot?: number;
  subTotal2Plg?: number;
  subTotal2Kwh?: number;
  subTotal2Tot?: number;
  nettoPlg?: number;
  nettoKwh?: number;
  nettoTot?: number;
  iii09Hal1Plg?: number;
  iii09Hal1Kwh?: number;
  iii09Hal1Beban?: number;
  iii09Hal1KwhRp?: number;
  iii09Hal1KvarhRp?: number;
  iii09Hal1Tot?: number;
  selisihPlg?: number;
  selisihKwh?: number;
  selisihTot?: number;
  ytdLaluPlg?: number;
  ytdLaluKwh?: number;
  ytdLaluTot?: number;
  ytdIniPlg?: number;
  ytdIniKwh?: number;
  ytdIniTot?: number;
  penerimaanRealKwh?: number;
  penerimaanRealTot?: number;
  saldoDiMukaTot?: number;
  lpbSkdirTot?: number;
  tokenPpobTot?: number;
  baris: EisBarisParsed[];
}

/** Hasil parsing satu set file untuk satu periode */
export interface ParsedGroup {
  bulan: number;
  tahun: number;
  unit: string;
  uid: string;
  pembukuan?: string;
  status?: string;
  bagian: BagianAp2t[];
  eis?: EisParsed;
  warnings: string[];
  files: string[];
}

/** File EIS yang terbaca valid tetapi tidak mendapat pasangan laporan AP2T
 *  dalam satu unggahan. Periode diambil dari nama file (mis. "nov.xls" ->
 *  November). Bisa dilampirkan ke laporan periode sama yang sudah ada di DB. */
export interface EisLepas {
  namaFile: string;
  bulan: number | null;
  tahun: number | null;
  /** belum-ada-laporan-ap2t | nama-file-tanpa-periode | duplikat */
  alasan: string;
  eis: EisParsed;
}

// ---------- Bentuk API ----------

export interface LaporanRingkas {
  id: string;
  bulan: number;
  tahun: number;
  unit: string;
  uid: string;
  status: string | null;
  uploadedAt: string;
  punyaLpb: boolean;
  punyaPasca: boolean;
  punyaEis: boolean;
  total: {
    pelanggan: number | null;
    daya: number | null;
    kwh: number | null;
    jumlah: number | null;
    rpPerKwh: number | null;
  };
  kumulatif: {
    jumlahYtd: number | null;
    kwhYtd: number | null;
  } | null;
}

export interface ValidasiField {
  field: string;
  label: string;
  total: number;
  lpbPlusPasca: number;
  selisih: number;
  ok: boolean;
}

export interface ValidasiKategori {
  kategori: string;
  nama: string;
  total: number;
  lpbPlusPasca: number;
  selisih: number;
  ok: boolean;
}

export interface HasilValidasi {
  adaTotalUpload: boolean;
  ok: boolean;
  utama: ValidasiField[];
  kategori: ValidasiKategori[];
}

export interface LaporanDetail {
  id: string;
  bulan: number;
  tahun: number;
  unit: string;
  uid: string;
  pembukuan: string | null;
  status: string | null;
  oleh: string | null;
  uploadedAt: string;
  bagian: BagianAp2t[];
  eis: EisParsed | null;
  validasi: HasilValidasi;
}
