import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

const AUTH_SECRET =
  process.env.AUTH_SECRET || "dfc-depalpur-apple-grade-secret-2026-change-in-prod";
export const ADMIN_COOKIE_NAME = "dfc_admin_session";

const VALID_ADMIN_ROLES = new Set(["SUPER_ADMIN", "BRANCH_MANAGER", "KITCHEN"]);

export interface AdminTokenPayload {
  id: string;
  email: string;
  name: string;
  role: string; // SUPER_ADMIN | BRANCH_MANAGER | KITCHEN
  branchId: string | null;
  branchName: string | null;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const key = Buffer.from(keyHex, "hex");
  if (derived.length !== key.length) return false;
  return crypto.timingSafeEqual(derived, key);
}

/**
 * Signs an Admin JWT with a dedicated "admin:" HMAC domain prefix so Rider tokens
 * can NEVER verify as Admin tokens even though they share the deployment secret.
 */
export function signAdminToken(payload: Omit<AdminTokenPayload, "exp">): string {
  const fullPayload: AdminTokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`admin:${data}`)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyAdminToken(token: string | undefined | null): AdminTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`admin:${data}`)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as AdminTokenPayload;
    if (
      !VALID_ADMIN_ROLES.has(parsed.role) ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Verifies same-origin CSRF protection for cookie-authenticated state-changing requests.
 */
function passesCsrfOriginCheck(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser clients / same-origin requests without Origin
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
    if (reqHost && originHost === reqHost) return true;
    const allowed = (process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return allowed.includes(origin);
  } catch {
    return false;
  }
}

export async function getAdminSession(req?: NextRequest): Promise<AdminTokenPayload | null> {
  if (req) {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const bearer = verifyAdminToken(authHeader.slice(7).trim());
      if (bearer) return bearer;
    }
    if (!passesCsrfOriginCheck(req)) return null;
    const cookieToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminToken(cookieToken);
  }
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE_NAME)?.value);
}

/**
 * Resolves the effective branchId scope for an admin request:
 * - Branch Manager / Kitchen is strictly locked to their assigned branchId.
 * - Super Admin can query any branchId or null (all branches).
 */
export function resolveAdminBranchScope(
  session: AdminTokenPayload,
  requestedBranchId?: string | null
): string | null {
  if (session.role !== "SUPER_ADMIN" && session.branchId) {
    return session.branchId;
  }
  if (!requestedBranchId || requestedBranchId === "ALL") return null;
  return requestedBranchId;
}

export interface RiderTokenPayload {
  id: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  name: string;
  phone: string;
  role: "RIDER";
  exp: number;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

/**
 * Signs a Rider JWT with a dedicated "rider:" HMAC domain prefix.
 */
export function signRiderToken(payload: Omit<RiderTokenPayload, "role" | "exp">): string {
  const fullPayload: RiderTokenPayload = {
    ...payload,
    role: "RIDER",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`rider:${data}`)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyRiderToken(token: string | undefined | null): RiderTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`rider:${data}`)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as RiderTokenPayload;
    if (parsed.role !== "RIDER" || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getRiderSession(req: NextRequest): RiderTokenPayload | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  return verifyRiderToken(authHeader.slice(7).trim());
}
