"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Save, Target as TargetIcon } from "lucide-react";
import { NAMA_BULAN, formatRupiahRingkas } from "@/lib/format";

interface TargetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  tahunAwal?: number;
}

export function TargetDialog({ open, onOpenChange, onSaved, tahunAwal }: TargetDialogProps) {
  const [tahun, setTahun] = useState(String(tahunAwal ?? new Date().getFullYear()));
  const [nilai, setNilai] = useState<string[]>(Array(12).fill(""));
  const [menyimpan, setMenyimpan] = useState(false);
  const [memuat, setMemuat] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMemuat(true);
    fetch(`/api/target?tahun=${tahun}`)
      .then((r) => r.json())
      .then((data) => {
        const arr = Array(12).fill("");
        (data.targets ?? []).forEach((t: { bulan: number; nilai: number }) => {
          arr[t.bulan - 1] = String(t.nilai);
        });
        setNilai(arr);
      })
      .finally(() => setMemuat(false));
  }, [open]);

  async function handleSave() {
    setMenyimpan(true);
    try {
      const targets = nilai
        .map((v, i) => ({ bulan: i + 1, nilai: Number(v.replace(/[^\d]/g, "")) }))
        .filter((t) => !isNaN(t.nilai));
      const res = await fetch("/api/target", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tahun: Number(tahun), targets }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal menyimpan target.");
        return;
      }
      toast.success("Target tersimpan", { description: `Target pendapatan tahun ${tahun} diperbarui.` });
      onSaved();
      onOpenChange(false);
    } finally {
      setMenyimpan(false);
    }
  }

  const totalTarget = nilai.reduce((a, v) => a + Number(v.replace(/[^\d]/g, "") || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TargetIcon className="h-5 w-5 text-amber-500" />
            Atur Target Pendapatan Bulanan
          </DialogTitle>
          <DialogDescription>
            Isi target pendapatan rekening per bulan (dalam Rupiah). Kosongkan untuk menghapus
            target bulan tersebut. Target dipakai pada tab Evaluasi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tahun-target">Tahun</Label>
            <Input
              id="tahun-target"
              type="number"
              value={tahun}
              min={2000}
              max={2100}
              onChange={(e) => setTahun(e.target.value)}
            />
          </div>

          {memuat ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {NAMA_BULAN.map((m, i) => (
                <div key={m} className="space-y-1">
                  <Label htmlFor={`target-${i}`} className="text-xs text-muted-foreground">
                    {m}
                  </Label>
                  <Input
                    id={`target-${i}`}
                    inputMode="numeric"
                    placeholder="contoh: 6500000000"
                    value={nilai[i]}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, "");
                      const arr = [...nilai];
                      arr[i] = raw;
                      setNilai(arr);
                    }}
                  />
                  {nilai[i] && (
                    <p className="text-xs text-amber-600">{formatRupiahRingkas(Number(nilai[i]))}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between border-t pt-3">
            <p className="text-sm text-muted-foreground">
              Total target: <span className="font-semibold text-foreground">{formatRupiahRingkas(totalTarget)}</span>
            </p>
            <Button
              onClick={handleSave}
              disabled={menyimpan || memuat}
              className="bg-[#0f172a] text-[#FFD400] hover:bg-[#1e293b]"
            >
              {menyimpan ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Simpan Target
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
