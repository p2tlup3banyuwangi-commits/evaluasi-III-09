"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChevronDown,
  LogOut,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import { toast } from "sonner";

export type RolePortal = "ADMIN" | "UP3" | "ULP";

export interface InfoUserMenu {
  nama: string;
  username: string;
  role: RolePortal;
  ulp: string | null;
}

/** Label & warna badge per peran — dipakai di seluruh portal */
export const LABEL_ROLE: Record<RolePortal, string> = {
  ADMIN: "Administrator",
  UP3: "Pengelola UP3",
  ULP: "Petugas ULP",
};

export function KelasBadgeRole(role: string): string {
  if (role === "ADMIN") return "border-amber-300 bg-amber-50 text-amber-700";
  if (role === "UP3") return "border-sky-300 bg-sky-50 text-sky-700";
  return "border-slate-300 bg-slate-50 text-slate-600";
}

const MATRIX: { hak: string; admin: boolean; up3: boolean; ulp: boolean; utama?: boolean }[] = [
  { hak: "Lihat dashboard & grafik evaluasi", admin: true, up3: true, ulp: true },
  { hak: "Unggah Excel laporan bulanan", admin: true, up3: true, ulp: true, utama: true },
  { hak: "Ekspor CSV & cetak PDF", admin: true, up3: true, ulp: true },
  { hak: "Hapus laporan", admin: true, up3: false, ulp: false },
  { hak: "Atur target pendapatan", admin: true, up3: false, ulp: false },
  { hak: "Buat pengguna (UP3 / ULP / Admin)", admin: true, up3: false, ulp: false, utama: true },
  { hak: "Nonaktifkan & reset password pengguna", admin: true, up3: false, ulp: false },
];

function Centang({ v }: { v: boolean }) {
  return v ? (
    <span className="font-bold text-emerald-600" aria-label="boleh">✓</span>
  ) : (
    <span className="text-slate-300" aria-label="tidak boleh">—</span>
  );
}

/** Tabel matriks hak akses 3 peran (dipakai di dialog & menu) */
export function TabelMatriks() {
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium">Hak Akses</th>
              <th className="px-3 py-2 text-center font-medium">ADMIN</th>
              <th className="px-3 py-2 text-center font-medium">UP3</th>
              <th className="px-3 py-2 text-center font-medium">ULP</th>
            </tr>
          </thead>
          <tbody>
            {MATRIX.map((m) => (
              <tr key={m.hak} className={`border-t ${m.utama ? "bg-amber-50/60" : "bg-white"}`}>
                <td className="px-3 py-2 text-slate-700">{m.hak}</td>
                <td className="px-3 py-2 text-center"><Centang v={m.admin} /></td>
                <td className="px-3 py-2 text-center"><Centang v={m.up3} /></td>
                <td className="px-3 py-2 text-center"><Centang v={m.ulp} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
        <span className="font-semibold">Hanya ADMIN yang dapat membuat &amp; mengelola pengguna.</span>{" "}
        Aturan ini ditegakkan di server (API pengguna menolak request dari peran lain), bukan hanya
        di tampilan.
      </p>
    </div>
  );
}

/** Dialog matriks hak akses (bisa dibuka semua peran) */
export function DialogMatriks({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-500" /> Matriks Hak Akses
          </DialogTitle>
          <DialogDescription>
            Peran yang tersedia: <b>ADMIN</b> (administrator penuh), <b>UP3</b> (pengelola unit
            UP3), dan <b>ULP</b> (petugas Unit Layanan Pelanggan).
          </DialogDescription>
        </DialogHeader>
        <TabelMatriks />
      </DialogContent>
    </Dialog>
  );
}

interface UserMenuProps {
  user: InfoUserMenu;
  isAdmin: boolean;
  onKelolaPengguna?: () => void;
  onAturTarget?: () => void;
}

/** Menu akun pengguna di header (menu user login) */
export function UserMenu({ user, isAdmin, onKelolaPengguna, onAturTarget }: UserMenuProps) {
  const [matriksOpen, setMatriksOpen] = useState(false);
  const inisial = user.nama
    .split(/\s+/)
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();

  async function keluar() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.info("Anda telah keluar.");
      window.location.reload();
    } catch {
      toast.error("Gagal keluar, coba lagi.");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 border-slate-600 bg-white/5 px-2.5 text-slate-100 hover:bg-slate-800 hover:text-white"
            aria-label="Menu akun pengguna"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD400] text-[11px] font-extrabold text-[#0f172a]">
              {inisial || "U"}
            </span>
            <span className="hidden max-w-28 truncate text-xs font-semibold sm:inline">
              {user.nama}
            </span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD400] text-sm font-extrabold text-[#0f172a]">
                {inisial || "U"}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{user.nama}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">@{user.username}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className={KelasBadgeRole(user.role)}>
                {user.role}
              </Badge>
              <span className="text-xs text-muted-foreground">{LABEL_ROLE[user.role]}</span>
            </div>
            {user.ulp && (
              <p className="truncate pt-0.5 text-xs text-muted-foreground">Unit: {user.ulp}</p>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setMatriksOpen(true)}>
            <ShieldCheck className="mr-2 h-4 w-4" /> Hak Akses Saya
          </DropdownMenuItem>
          {isAdmin && (
            <>
              <DropdownMenuItem onClick={onKelolaPengguna}>
                <Users className="mr-2 h-4 w-4" /> Kelola Pengguna
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onAturTarget}>
                <Target className="mr-2 h-4 w-4" /> Atur Target
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={keluar} className="text-red-600 focus:text-red-700">
            <LogOut className="mr-2 h-4 w-4" /> Keluar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogMatriks open={matriksOpen} onOpenChange={setMatriksOpen} />
    </>
  );
}
