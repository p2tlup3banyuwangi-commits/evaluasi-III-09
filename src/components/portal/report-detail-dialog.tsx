"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatAngka, formatRupiah, NAMA_BULAN } from "@/lib/format";
import type { Laporan } from "@/lib/types";
import { FileSpreadsheet } from "lucide-react";

interface DetailDialogProps {
  laporan: Laporan | null;
  onOpenChange: (open: boolean) => void;
}

export function DetailDialog({ laporan, onOpenChange }: DetailDialogProps) {
  if (!laporan) return null;

  const totalPelanggan = laporan.baris.reduce((a, b) => a + (b.jumlahPelanggan ?? 0), 0);
  const totalLembar = laporan.baris.reduce((a, b) => a + (b.lembarRekening ?? 0), 0);
  const totalNilai = laporan.baris.reduce((a, b) => a + b.nilaiRekening, 0);
  const totalUts = laporan.baris.reduce((a, b) => a + (b.uangSusulan ?? 0), 0);

  return (
    <Dialog open={!!laporan} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{laporan.judul}</DialogTitle>
          <DialogDescription className="flex items-center gap-1">
            <FileSpreadsheet className="h-4 w-4" /> Sumber: {laporan.namaFile}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto rounded-lg border">
          <Table>
            <TableHeader className="sticky top-0 bg-muted">
              <TableRow>
                <TableHead className="w-10">No</TableHead>
                <TableHead>Golongan Tarif</TableHead>
                <TableHead className="text-right">Pelanggan</TableHead>
                <TableHead className="text-right">Lembar Rek.</TableHead>
                <TableHead className="text-right">Nilai Rekening</TableHead>
                <TableHead className="text-right">UTS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {laporan.baris.map((b, i) => (
                <TableRow key={b.id}>
                  <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{b.golongan}</TableCell>
                  <TableCell className="text-right">
                    {b.jumlahPelanggan !== null ? formatAngka(b.jumlahPelanggan) : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    {b.lembarRekening !== null ? formatAngka(b.lembarRekening) : "-"}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatRupiah(b.nilaiRekening)}
                  </TableCell>
                  <TableCell className="text-right">
                    {b.uangSusulan ? formatRupiah(b.uangSusulan) : "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>Total ({NAMA_BULAN[laporan.bulan - 1]} {laporan.tahun})</TableCell>
                <TableCell className="text-right">{formatAngka(totalPelanggan)}</TableCell>
                <TableCell className="text-right">{formatAngka(totalLembar)}</TableCell>
                <TableCell className="text-right">{formatRupiah(totalNilai)}</TableCell>
                <TableCell className="text-right">{totalUts ? formatRupiah(totalUts) : "-"}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
        {laporan.catatan && (
          <p className="text-xs text-muted-foreground">Catatan: {laporan.catatan}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
