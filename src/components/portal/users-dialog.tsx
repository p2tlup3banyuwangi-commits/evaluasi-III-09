"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, KeyRound, Trash2, UserPlus, Users, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { TabelMatriks, KelasBadgeRole } from "@/components/portal/user-menu";

interface Pengguna {
  id: string;
  username: string;
  nama: string;
  role: "ADMIN" | "UP3" | "ULP";
  ulp: string | null;
  aktif: boolean;
  createdAt: string;
}

interface UsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selfUsername: string;
}

export function UsersDialog({ open, onOpenChange, selfUsername }: UsersDialogProps) {
  const [users, setUsers] = useState<Pengguna[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [hapusTarget, setHapusTarget] = useState<Pengguna | null>(null);
  const [resetTarget, setResetTarget] = useState<Pengguna | null>(null);
  const [sandiBaru, setSandiBaru] = useState("");
  const [form, setForm] = useState({
    username: "",
    password: "",
    nama: "",
    role: "ULP" as "ULP" | "UP3" | "ADMIN",
    ulp: "",
  });

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (res.ok) setUsers(data.users ?? []);
      else toast.error(data.error || "Gagal memuat pengguna.");
    } catch {
      toast.error("Gagal memuat pengguna.");
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    if (open) muat();
  }, [open, muat]);

  async function tambah(e: React.FormEvent) {
    e.preventDefault();
    setMenyimpan(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membuat pengguna.");
        return;
      }
      toast.success(`Pengguna ${data.user.username} (${data.user.role}) berhasil dibuat.`);
      setForm({ username: "", password: "", nama: "", role: "ULP", ulp: "" });
      muat();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function ubah(id: string, body: Record<string, unknown>, pesan: string) {
    const res = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Gagal mengubah pengguna.");
      return;
    }
    toast.success(pesan);
    muat();
  }

  async function hapus() {
    if (!hapusTarget) return;
    const res = await fetch(`/api/users/${hapusTarget.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Gagal menghapus pengguna.");
    } else {
      toast.success(`Pengguna ${hapusTarget.username} dihapus.`);
      muat();
    }
    setHapusTarget(null);
  }

  async function resetSandi() {
    if (!resetTarget) return;
    if (sandiBaru.length < 5) {
      toast.error("Password minimal 5 karakter.");
      return;
    }
    await ubah(resetTarget.id, { password: sandiBaru }, `Password ${resetTarget.username} diatur ulang.`);
    setResetTarget(null);
    setSandiBaru("");
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-amber-500" /> Manajemen Pengguna
            </DialogTitle>
            <DialogDescription>
              <b>Hanya ADMIN yang dapat membuat pengguna.</b> Peran yang tersedia: ULP (unggah &amp;
              lihat), UP3 (pengelola unit), dan ADMIN (penuh — termasuk membuat pengguna).
            </DialogDescription>
          </DialogHeader>

          {/* Form tambah */}
          <form onSubmit={tambah} className="space-y-3 rounded-xl border bg-slate-50/60 p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <UserPlus className="h-4 w-4 text-amber-500" /> Tambah Pengguna
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-username">Username</Label>
                <Input
                  id="u-username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="mis. ulp1 / banyuwangi.ulp"
                  className="h-9 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-password">Password</Label>
                <Input
                  id="u-password"
                  type="text"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="min. 5 karakter"
                  className="h-9 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-nama">Nama Lengkap</Label>
                <Input
                  id="u-nama"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="mis. Budi Santoso"
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-role">Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) => setForm({ ...form, role: v as "ULP" | "UP3" | "ADMIN" })}
                >
                  <SelectTrigger id="u-role" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ULP">ULP — unggah &amp; lihat</SelectItem>
                    <SelectItem value="UP3">UP3 — pengelola unit</SelectItem>
                    <SelectItem value="ADMIN">ADMIN — penuh</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.role !== "ADMIN" && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="u-ulp">Nama Unit {form.role === "UP3" ? "(UP3)" : "(ULP)"}</Label>
                  <Input
                    id="u-ulp"
                    value={form.ulp}
                    onChange={(e) => setForm({ ...form, ulp: e.target.value })}
                    placeholder={form.role === "UP3" ? "mis. UP3 BANYUWANGI" : "mis. ULP BANYUWANGI KOTA"}
                    className="h-9"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={
                  menyimpan ||
                  !form.username ||
                  !form.password ||
                  !form.nama ||
                  (form.role !== "ADMIN" && !form.ulp)
                }
                className="bg-[#0f172a] text-[#FFD400] hover:bg-[#1e293b]"
              >
                {menyimpan ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
                Buat Pengguna
              </Button>
            </div>
          </form>

          {/* Daftar pengguna */}
          <div className="max-h-72 overflow-y-auto rounded-xl border">
            {memuat ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Pengguna</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="hidden px-3 py-2 font-medium sm:table-cell">ULP / Unit</th>
                    <th className="px-3 py-2 text-center font-medium">Aktif</th>
                    <th className="px-3 py-2 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t bg-white">
                      <td className="px-3 py-2.5">
                        <p className="font-mono text-xs text-slate-900">{u.username}</p>
                        <p className="text-xs text-muted-foreground">{u.nama}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={KelasBadgeRole(u.role)}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="hidden px-3 py-2.5 text-xs text-muted-foreground sm:table-cell">
                        {u.ulp ?? "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-center">
                          <Switch
                            checked={u.aktif}
                            onCheckedChange={(v) =>
                              ubah(u.id, { aktif: v }, `${u.username} ${v ? "diaktifkan" : "dinonaktifkan"}.`)
                            }
                            disabled={u.username === selfUsername}
                            aria-label={`Aktifkan/Nonaktifkan ${u.username}`}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setResetTarget(u);
                              setSandiBaru("");
                            }}
                            aria-label={`Reset password ${u.username}`}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-600 hover:bg-red-50 hover:text-red-700"
                            disabled={u.username === selfUsername}
                            onClick={() => setHapusTarget(u)}
                            aria-label={`Hapus ${u.username}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-sm text-muted-foreground">
                        Belum ada pengguna.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
          {/* Matriks hak akses */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck className="h-4 w-4 text-amber-500" /> Matriks Hak Akses
            </p>
            <TabelMatriks />
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!hapusTarget} onOpenChange={(v) => !v && setHapusTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pengguna {hapusTarget?.username}?</AlertDialogTitle>
            <AlertDialogDescription>
              Akun tidak dapat dipakai lagi untuk login. Riwayat laporan yang pernah diunggah tidak
              terpengaruh.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={hapus}>
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset password */}
      <Dialog open={!!resetTarget} onOpenChange={(v) => !v && setResetTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-500" /> Atur Ulang Password
            </DialogTitle>
            <DialogDescription>
              Password baru untuk{" "}
              <span className="font-mono font-medium text-slate-700">{resetTarget?.username}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sandi-baru">Password Baru</Label>
              <Input
                id="sandi-baru"
                type="text"
                value={sandiBaru}
                onChange={(e) => setSandiBaru(e.target.value)}
                placeholder="min. 5 karakter"
                className="font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setResetTarget(null)}>
                Batal
              </Button>
              <Button
                onClick={resetSandi}
                disabled={sandiBaru.length < 5}
                className="bg-[#0f172a] text-[#FFD400] hover:bg-[#1e293b]"
              >
                Simpan
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
