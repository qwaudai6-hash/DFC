import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";

export async function OPTIONS() {
  return corsOptions();
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`coupon-validate:${getClientIp(req)}`, 25, 10 * 60_000);
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterSec);

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const subtotal = Number(body.subtotal || 0);

    if (!code) {
      return jsonError("Please enter a promo code", 400);
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.isActive) {
      return jsonError("Invalid or inactive promo code", 404);
    }

    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      return jsonError("This promo code has expired", 400);
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return jsonError("This promo code has reached its redemption limit", 400);
    }

    if (subtotal < coupon.minOrderAmount) {
      return jsonError(
        `Minimum order of Rs. ${coupon.minOrderAmount.toLocaleString("en-PK")} required for ${coupon.code}`,
        400
      );
    }

    let discount =
      coupon.discountType === "PERCENT"
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;

    if (coupon.maxDiscount !== null && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
    discount = Math.min(discount, subtotal);

    return jsonOk({
      valid: true,
      code: coupon.code,
      title: coupon.title,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discount,
    });
  } catch (err) {
    console.error("POST /api/v1/coupons/validate failed:", err);
    return jsonError("Unable to validate promo code", 500);
  }
}
