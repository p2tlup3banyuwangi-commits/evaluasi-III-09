import crypto from "crypto";

export const IS_PROD = process.env.NODE_ENV === "production";

// Kunci bawaan hanya boleh dipakai saat pengembangan lokal. Di produksi, kunci
// WAJIB diisi lewat env ADMIN_SECRET (acak, min. 32 karakter) — kunci bawaan
// bersifat publik di repo, sehingga siapa pun bisa memalsukan token admin.
const KUNCI_BAWAAN = "tul-iii09-portal-secret-key";
const SECRET = process.env.ADMIN_SECRET || (IS_PROD ? "" : KUNCI_BAWAAN);

/** true bila kunci penanda token aman dipakai */
export function kunciSesiAman(): boolean {
  if (!SECRET) return false;
  if (IS_PROD && (SECRET === KUNCI_BAWAAN || SECRET.length < 32)) return false;
  return true;
}

// Password admin awal (hanya dipakai saat tabel User masih kosong).
// Di produksi wajib diisi lewat env ADMIN_PASSWORD; tidak ada nilai bawaan.
export const DEFAULT_ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD || (IS_PROD ? "" : "admin123");
export const COOKIE_NAME = "tul_admin";

export type RolePengguna = "ADMIN" | "UP3" | "ULP";

export interface SesiInfo {
  userId: string;
  role: RolePengguna;
}

// ---------- Password (scrypt, tanpa dependensi eksternal) ----------

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, tersimpan: string): boolean {
  const [salt, hash] = tersimpan.split(":");
  if (!salt || !hash) return false;
  const kandidat = crypto.scryptSync(password, salt, 64);
  const asli = Buffer.from(hash, "hex");
  try {
    return crypto.timingSafeEqual(kandidat, asli);
  } catch {
    return false;
  }
}

// ---------- Token sesi: userId.role.timestamp.signature (HMAC-SHA256) ----------

/** Buat token login berisi identitas pengguna */
export function createToken(userId: string, role: RolePengguna): string {
  if (!kunciSesiAman()) {
    throw new Error("ADMIN_SECRET belum diatur dengan aman.");
  }
  const payload = `${userId}.${role}.${Date.now()}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

/** Verifikasi token dari cookie, kembalikan sesi bila valid */
export function verifyToken(token?: string | null): SesiInfo | null {
  if (!token || !kunciSesiAman()) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [userId, role, ts, sig] = parts;
  if (!userId || (role !== "ADMIN" && role !== "UP3" && role !== "ULP") || !ts || !sig) return null;
  // sesi maksimal 7 hari
  const umur = Date.now() - Number(ts);
  if (!isFinite(umur) || umur < 0 || umur > 7 * 24 * 60 * 60 * 1000) return null;
  const expected = crypto.createHmac("sha256", SECRET).update(`${userId}.${role}.${ts}`).digest("hex");
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return { userId, role };
}

/** Ambil sesi dari cookie request */
export function getSesiRequest(request: Request): SesiInfo | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!match) return null;
  return verifyToken(decodeURIComponent(match.slice(COOKIE_NAME.length + 1)));
}

/** Cek apakah request membawa sesi admin yang valid */
export function isAdminRequest(request: Request): boolean {
  return getSesiRequest(request)?.role === "ADMIN";
}

/** Cek apakah request membawa sesi login yang valid (admin maupun ULP) */
export function isLoginRequest(request: Request): boolean {
  return getSesiRequest(request) !== null;
}
