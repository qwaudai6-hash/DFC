import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return jsonOk({ coupons });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const title = String(body.title || "").trim();
    const discountValue = Math.round(Number(body.discountValue || 0));
    if (!code || !title || discountValue <= 0) {
      return jsonError("Code, title, and positive discount value are required", 400);
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        title,
        discountType: body.discountType === "FLAT" ? "FLAT" : "PERCENT",
        discountValue,
        minOrderAmount: Math.round(Number(body.minOrderAmount || 0)),
        maxDiscount: body.maxDiscount ? Math.round(Number(body.maxDiscount)) : null,
        usageLimit: body.usageLimit ? Math.round(Number(body.usageLimit)) : null,
        isActive: body.isActive !== false,
      },
    });
    return jsonOk({ coupon }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/coupons failed:", err);
    return jsonError("Coupon code may already exist", 400);
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) return jsonError("Coupon ID required", 400);

    const updated = await prisma.coupon.update({
      where: { id },
      data: {
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
        ...(body.discountValue !== undefined
          ? { discountValue: Math.round(Number(body.discountValue)) }
          : {}),
        ...(body.minOrderAmount !== undefined
          ? { minOrderAmount: Math.round(Number(body.minOrderAmount)) }
          : {}),
      },
    });
    return jsonOk({ coupon: updated });
  } catch (err) {
    console.error("PATCH /api/v1/admin/coupons failed:", err);
    return jsonError("Failed to update coupon", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return jsonError("Coupon ID required", 400);
    await prisma.coupon.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/v1/admin/coupons failed:", err);
    return jsonError("Failed to delete coupon", 500);
  }
}
