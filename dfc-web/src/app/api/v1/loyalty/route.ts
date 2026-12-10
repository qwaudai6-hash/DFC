import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";

export async function OPTIONS() {
  return corsOptions();
}

const TIERS = [
  { name: "Bronze", min: 0, perk: "1 point per Rs. 100 spent" },
  { name: "Silver", min: 500, perk: "Priority kitchen queue" },
  { name: "Gold", min: 1500, perk: "Free dip with every order" },
  { name: "Platinum", min: 3500, perk: "Free delivery on every order" },
];

function lastDigits(phone: string) {
  return phone.replace(/\D/g, "").slice(-10);
}

/** GET /api/v1/loyalty?phone=0300... → points, tier, referral code (derived from delivered orders). */
export async function GET(req: NextRequest) {
  const rl = checkRateLimit(`loyalty:${getClientIp(req)}`, 25, 10 * 60_000);
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterSec);

  try {
    const phone = lastDigits(new URL(req.url).searchParams.get("phone") || "");
    if (phone.length < 10) return jsonError("Valid phone number required", 400);

    const orders = await prisma.order.findMany({
      where: { customerPhone: { contains: phone.slice(-7) }, status: "DELIVERED" },
      select: { total: true, customerPhone: true },
    });
    const mine = orders.filter((o) => lastDigits(o.customerPhone) === phone);
    const spent = mine.reduce((s, o) => s + o.total, 0);
    const points = Math.floor(spent / 100);

    let tierIdx = 0;
    TIERS.forEach((t, i) => {
      if (points >= t.min) tierIdx = i;
    });
    const next = TIERS[tierIdx + 1] || null;

    return jsonOk({
      phone,
      deliveredOrders: mine.length,
      totalSpent: spent,
      points,
      tier: TIERS[tierIdx].name,
      perk: TIERS[tierIdx].perk,
      nextTier: next ? { name: next.name, pointsNeeded: next.min - points } : null,
      referralCode: `DFC${phone.slice(-6)}`,
      referralNote: "Friend ko yeh code dein — unka pehla order Rs. 100 off (WELCOME100), aur aapko 50 bonus points.",
    });
  } catch (err) {
    console.error("GET /api/v1/loyalty failed:", err);
    return jsonError("Failed to load loyalty", 500);
  }
}
