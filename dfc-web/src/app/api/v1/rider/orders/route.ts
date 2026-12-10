import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRiderSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeOrder } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = getRiderSession(req);
  if (!session) return jsonError("Unauthorized rider session", 401);

  try {
    const [rider, orders] = await Promise.all([
      prisma.rider.findUnique({
        where: { id: session.id },
        include: { branch: true },
      }),
      prisma.order.findMany({
        where: { riderId: session.id },
        include: { items: true, branch: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    if (!rider || !rider.isActive) {
      return jsonError("Rider account is inactive", 403);
    }

    const serialized = orders.map(serializeOrder);
    const activeOrders = serialized.filter(
      (o) => o.status !== "DELIVERED" && o.status !== "CANCELLED"
    );
    const completedOrders = serialized.filter((o) => o.status === "DELIVERED");

    let cashCollected = 0;
    let cardCollected = 0;
    let digitalCollected = 0;

    for (const o of completedOrders) {
      const amt = o.collectedAmount ?? o.total;
      const method = (o.collectedPaymentMethod || o.paymentMethod || "COD").toUpperCase();
      if (method === "CARD") {
        cardCollected += amt;
      } else if (method === "JAZZCASH" || method === "EASYPAISA" || method === "BANK") {
        digitalCollected += amt;
      } else {
        cashCollected += amt;
      }
    }

    return jsonOk({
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
      summary: {
        activeCount: activeOrders.length,
        deliveredCount: completedOrders.length,
        cashCollected,
        cardCollected,
        digitalCollected,
        totalCollected: cashCollected + cardCollected + digitalCollected,
      },
      activeOrders,
      completedOrders,
    });
  } catch (err) {
    console.error("GET /api/v1/rider/orders failed:", err);
    return jsonError("Failed to load rider orders", 500);
  }
}
