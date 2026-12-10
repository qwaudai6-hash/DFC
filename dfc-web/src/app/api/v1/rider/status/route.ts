import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRiderSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function PATCH(req: NextRequest) {
  const session = getRiderSession(req);
  if (!session) return jsonError("Unauthorized rider session", 401);

  try {
    const body = await req.json();
    const status = String(body.status || "").toUpperCase();
    if (!["AVAILABLE", "ON_DELIVERY", "OFFLINE"].includes(status)) {
      return jsonError("Invalid rider status", 400);
    }

    const updated = await prisma.rider.update({
      where: { id: session.id },
      data: { status },
    });

    return jsonOk({ status: updated.status });
  } catch (err) {
    console.error("PATCH /api/v1/rider/status failed:", err);
    return jsonError("Failed to update rider status", 500);
  }
}
