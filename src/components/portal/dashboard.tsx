"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Wallet,
  FileSpreadsheet,
  Users,
  TrendingUp,
  TrendingDown,
  Eye,
  Trash2,
} from "lucide-react";
import {
  NAMA_BULAN,
  formatAngka,
  formatRupiah,
  formatRupiahRingkas,
  formatTanggal,
} from "@/lib/format";
import type { Laporan } from "@/lib/types";

const WARNA_PIE = [
  "#FFD400", "#F59E0B", "#D97706", "#B45309", "#0F172A",
  "#475569", "#94A3B8", "#059669", "#10B981", "#6B7280",
];

interface DashboardProps {
  laporanList: Laporan[];
  isAdmin: boolean;
  onDelete: (l: Laporan) => void;
  onOpenDetail: (l: Laporan) => void;
}

export function Dashboard({ laporanList, isAdmin, onDelete, onOpenDetail }: DashboardProps) {
  const [periodeGolongan, setPeriodeGolongan] = useState("all");
  const [hapusTarget, setHapusTarget] = useState<Laporan | null>(null);

  // Deret bulanan naik: [{label, nilai, pelanggan}]
  const dataBulanan = useMemo(() => {
    const map = new Map<string, { tahun: number; bulan: number; nilai: number }>();
    for (const l of laporanList) {
      const key = `${l.tahun}-${String(l.bulan).padStart(2, "0")}`;
      const prev = map.get(key);
      const nilai = l.baris.reduce((a, b) => a + b.nilaiRekening, 0);
      if (prev) prev.nilai += nilai;
      else map.set(key, { tahun: l.tahun, bulan: l.bulan, nilai });
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, v]) => ({
        key,
        label: `${NAMA_BULAN[v.bulan - 1].slice(0, 3)} ${String(v.tahun).slice(2)}`,
        nama: `${NAMA_BULAN[v.bulan - 1]} ${v.tahun}`,
        nilai: v.nilai,
      }));
  }, [laporanList]);

  const terakhir = dataBulanan[dataBulanan.length - 1];
  const sebelumnya = dataBulanan[dataBulanan.length - 2];
  const delta = useMemo(() => {
    if (!terakhir || !sebelumnya || sebelumnya.nilai === 0) return null;
    return ((terakhir.nilai - sebelumnya.nilai) / sebelumnya.nilai) * 100;
  }, [terakhir, sebelumnya]);

  const totalKeseluruhan = useMemo(
    () => laporanList.reduce((a, l) => a + l.baris.reduce((x, b) => x + b.nilaiRekening, 0), 0),
    [laporanList]
  );

  // Pelanggan bulan terbaru (laporan dengan periode terbaru)
  const pelangganTerbaru = useMemo(() => {
    if (!terakhir) return null;
    const l = laporanList.find(
      (x) => x.tahun === terakhir.key.split("-")[0] && Number(x.tahun) === Number(terakhir.key.split("-")[0]) && x.bulan === Number(terakhir.key.split("-")[1])
    );
    const target = l ?? laporanList.find((x) => `${x.tahun}-${String(x.bulan).padStart(2, "0")}` === terakhir.key);
    return target ? target.baris.reduce((a, b) => a + (b.jumlahPelanggan ?? 0), 0) : null;
  }, [laporanList, terakhir]);

  // Pendapatan per golongan untuk periode terpilih
  const dataGolongan = useMemo(() => {
    const filtered =
      periodeGolongan === "all"
        ? laporanList
        : laporanList.filter((l) => `${l.tahun}-${String(l.bulan).padStart(2, "0")}` === periodeGolongan);
    const map = new Map<string, number>();
    for (const l of filtered) {
      for (const b of l.baris) {
        map.set(b.golongan, (map.get(b.golongan) ?? 0) + b.nilaiRekening);
      }
    }
    const arr = [...map.entries()].sort((a, b) => b[1] - a[1]);
    if (arr.length <= 9) return arr.map(([nama, nilai]) => ({ nama, nilai }));
    const top = arr.slice(0, 8);
    const lainnya = arr.slice(8).reduce((a, [, v]) => a + v, 0);
    return [...top.map(([nama, nilai]) => ({ nama, nilai })), { nama: "Lainnya", nilai: lainnya }];
  }, [laporanList, periodeGolongan]);

  const totalGolongan = dataGolongan.reduce((a, d) => a + d.nilai, 0);

  return (
    <div className="space-y-6">
      {/* Kartu ringkasan */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-[#FFD400]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Wallet className="h-4 w-4 text-amber-500" /> Total Pendapatan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatRupiahRingkas(totalKeseluruhan)}</p>
            <p className="text-xs text-muted-foreground">Akumulasi semua periode</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#0F172A]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <FileSpreadsheet className="h-4 w-4 text-amber-500" /> Jumlah Laporan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{laporanList.length}</p>
            <p className="text-xs text-muted-foreground">File Excel III-09 terupload</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#FFD400]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              {delta === null ? (
                <TrendingUp className="h-4 w-4 text-amber-500" />
              ) : delta >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
              Bulan Terakhir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{terakhir ? formatRupiahRingkas(terakhir.nilai) : "-"}</p>
            <p className="text-xs text-muted-foreground">
              {terakhir ? terakhir.nama : "-"}
              {delta !== null && (
                <span className={delta >= 0 ? " text-emerald-600" : " text-red-600"}>
                  {" "}
                  ({delta >= 0 ? "+" : ""}
                  {delta.toLocaleString("id-ID", { maximumFractionDigits: 1 })}% vs bulan lalu)
                </span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#0F172A]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Users className="h-4 w-4 text-amber-500" /> Pelanggan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {pelangganTerbaru !== null ? formatAngka(pelangganTerbaru) : "-"}
            </p>
            <p className="text-xs text-muted-foreground">Periode {terakhir ? terakhir.nama : "-"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Nilai Rekening per Bulan</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataBulanan} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatRupiahRingkas(Number(v))} width={72} />
                <Tooltip
                  formatter={(v) => [formatRupiah(Number(v)), "Nilai Rekening"]}
                  labelFormatter={(l, p) => (p[0] ? p[0].payload.nama : String(l))}
                />
                <Bar dataKey="nilai" fill="#FFD400" stroke="#0F172A" strokeWidth={1} radius={[6, 6, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Pendapatan per Golongan Tarif</CardTitle>
            <Select value={periodeGolongan} onValueChange={setPeriodeGolongan}>
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Periode</SelectItem>
                {[...dataBulanan].reverse().map((d) => (
                  <SelectItem key={d.key} value={d.key}>
                    {d.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dataGolongan}
                  dataKey="nilai"
                  nameKey="nama"
                  innerRadius="45%"
                  outerRadius="72%"
                  paddingAngle={2}
                  label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {dataGolongan.map((_, i) => (
                    <Cell key={i} fill={WARNA_PIE[i % WARNA_PIE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [formatRupiahRingkas(Number(v)), n]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 max-h-24 overflow-y-auto text-xs leading-5">
              {dataGolongan.map((d, i) => (
                <div key={d.nama} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: WARNA_PIE[i % WARNA_PIE.length] }}
                    />
                    <span className="truncate">{d.nama}</span>
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {totalGolongan ? ((d.nilai / totalGolongan) * 100).toFixed(1) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabel daftar laporan */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daftar Laporan Terupload</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Periode</TableHead>
                <TableHead>Judul</TableHead>
                <TableHead className="text-right">Golongan</TableHead>
                <TableHead className="text-right">Nilai Rekening</TableHead>
                <TableHead className="hidden md:table-cell">Diupload</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {laporanList.map((l) => {
                const total = l.baris.reduce((a, b) => a + b.nilaiRekening, 0);
                return (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap font-medium">
                      {NAMA_BULAN[l.bulan - 1]} {l.tahun}
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate">{l.judul}</TableCell>
                    <TableCell className="text-right">{l.baris.length}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">
                      {formatRupiah(total)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                      {formatTanggal(l.uploadedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="outline" size="icon" onClick={() => onOpenDetail(l)} aria-label="Lihat detail">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {isAdmin && (
                          <Button
                            variant="outline"
                            size="icon"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setHapusTarget(l)}
                            aria-label="Hapus laporan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog open={!!hapusTarget} onOpenChange={(o) => !o && setHapusTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus laporan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {hapusTarget?.judul} beserta {hapusTarget?.baris.length} baris data golongan akan
              dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (hapusTarget) onDelete(hapusTarget);
                setHapusTarget(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
