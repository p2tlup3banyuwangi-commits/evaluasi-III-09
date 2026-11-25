import crypto from "crypto";

const SECRET = process.env.ADMIN_SECRET || "tul-iii09-portal-secret-key";
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
export const COOKIE_NAME = "tul_admin";

/** Buat token login sederhana berbasis HMAC (payload.timestamp.signature) */
export function createToken(): string {
  const payload = `admin.${Date.now()}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

/** Verifikasi token dari cookie */
export function verifyToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, ts, sig] = parts;
  if (role !== "admin" || !ts || !sig) return false;
  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(`${role}.${ts}`)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

/** Cek apakah request membawa cookie admin yang valid */
export function isAdminRequest(request: Request): boolean {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!match) return false;
  return verifyToken(decodeURIComponent(match.slice(COOKIE_NAME.length + 1)));
}
