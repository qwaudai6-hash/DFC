import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();
    const productId = String(body.productId || "");
    const branchId =
      session.role !== "SUPER_ADMIN" && session.branchId
        ? session.branchId
        : String(body.branchId || "");

    if (!productId || !branchId) {
      return jsonError("productId and branchId are required", 400);
    }

    const stock = await prisma.branchProductStock.upsert({
      where: { branchId_productId: { branchId, productId } },
      update: {
        isAvailable: Boolean(body.isAvailable),
        ...(body.priceOverride !== undefined
          ? { priceOverride: body.priceOverride ? Math.round(Number(body.priceOverride)) : null }
          : {}),
      },
      create: {
        branchId,
        productId,
        isAvailable: Boolean(body.isAvailable),
        priceOverride: body.priceOverride ? Math.round(Number(body.priceOverride)) : null,
      },
    });

    return jsonOk({ stock });
  } catch (err) {
    console.error("PATCH /api/v1/admin/products/branch-stock failed:", err);
    return jsonError("Failed to update branch product stock", 500);
  }
}
