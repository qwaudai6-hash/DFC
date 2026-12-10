import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizePhone, signRiderToken, verifyPassword } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";

export async function OPTIONS() {
  return corsOptions();
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`rider-login:${getClientIp(req)}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return rateLimitedResponse(rl.retryAfterSec, "Too many rider login attempts. Please wait.");
  }

  try {
    const body = await req.json();
    const rawPhone = String(body.phone || "").trim();
    const password = String(body.password || "");

    if (!rawPhone || !password) {
      return jsonError("Phone number and password are required", 400);
    }

    const norm = normalizePhone(rawPhone);
    const tail = norm.slice(-10);

    const riders = await prisma.rider.findMany({
      where: { isActive: true },
      include: { branch: true },
    });

    const rider = riders.find((r) => {
      const rNorm = normalizePhone(r.phone);
      return rNorm === norm || (tail.length >= 9 && rNorm.endsWith(tail));
    });

    if (!rider || !rider.passwordHash || !verifyPassword(password, rider.passwordHash)) {
      return jsonError("Invalid rider phone number or password", 401);
    }

    const token = signRiderToken({
      id: rider.id,
      branchId: rider.branchId,
      branchCode: rider.branch.code,
      branchName: rider.branch.name,
      name: rider.name,
      phone: rider.phone,
    });

    return jsonOk({
      token,
      rider: {
        id: rider.id,
        name: rider.name,
        phone: rider.phone,
        vehicleNumber: rider.vehicleNumber,
        status: rider.status,
        branchId: rider.branchId,
        branchCode: rider.branch.code,
        branchName: rider.branch.name,
        branchCity: rider.branch.city,
        branchAddress: rider.branch.address,
        branchPhone: rider.branch.phonePrimary,
      },
    });
  } catch (err) {
    console.error("POST /api/v1/rider/login failed:", err);
    return jsonError("Rider sign-in failed", 500);
  }
}
