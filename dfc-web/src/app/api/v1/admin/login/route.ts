import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ADMIN_COOKIE_NAME, signAdminToken, verifyPassword } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";

export async function OPTIONS() {
  return corsOptions();
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-login:${ip}`, 8, 15 * 60_000);
  if (!rl.allowed) {
    return rateLimitedResponse(
      rl.retryAfterSec,
      "Too many login attempts. Please wait before trying again."
    );
  }

  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return jsonError("Email and password are required", 400);
    }

    const user = await prisma.adminUser.findUnique({
      where: { email },
      include: { branch: true },
    });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonError("Invalid email or password", 401);
    }

    const token = signAdminToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      branchId: user.branchId,
      branchName: user.branch?.name ?? null,
    });

    const res = jsonOk({
      token,
      admin: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        branchId: user.branchId,
        branchName: user.branch?.name ?? null,
      },
    });

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("POST /api/v1/admin/login failed:", err);
    return jsonError("Login failed", 500);
  }
}
