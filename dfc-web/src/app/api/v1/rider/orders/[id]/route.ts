import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRiderSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeOrder } from "@/lib/serializers";
import type { StatusHistoryEntry } from "@/lib/types";

export async function OPTIONS() {
  return corsOptions();
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = getRiderSession(req);
  if (!session) return jsonError("Unauthorized rider session", 401);

  try {
    const { id } = await context.params;
    const body = await req.json();

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return jsonError("Order not found", 404);
    if (order.riderId !== session.id) {
      return jsonError("Forbidden: This order is not assigned to you", 403);
    }
    if (order.status === "CANCELLED") {
      return jsonError("Cannot update a cancelled order", 400);
    }
    if (order.status === "DELIVERED") {
      return jsonError("This order has already been delivered", 400);
    }

    const nextStatus = String(body.status || "").toUpperCase();
    if (nextStatus !== "OUT_FOR_DELIVERY" && nextStatus !== "DELIVERED") {
      return jsonError("Riders can update orders to OUT_FOR_DELIVERY or DELIVERED", 400);
    }

    const collectedMethodRaw = String(
      body.collectedPaymentMethod || (order.paymentMethod === "COD" ? "CASH" : order.paymentMethod)
    ).toUpperCase();
    const validMethods = new Set(["CASH", "CARD", "JAZZCASH", "EASYPAISA"]);
    const collectedPaymentMethod = validMethods.has(collectedMethodRaw)
      ? collectedMethodRaw
      : "CASH";

    const collectedAmount =
      body.collectedAmount !== undefined
        ? Math.max(0, Math.round(Number(body.collectedAmount)))
        : order.total;
    const deliveryNote = body.deliveryNote ? String(body.deliveryNote).trim().slice(0, 240) : null;

    let history: StatusHistoryEntry[] = [];
    try {
      history = JSON.parse(order.statusHistory) as StatusHistoryEntry[];
    } catch {
      history = [];
    }

    history.push({
      status: nextStatus as StatusHistoryEntry["status"],
      timestamp: new Date().toISOString(),
      note:
        nextStatus === "DELIVERED"
          ? `Delivered by rider ${session.name} · Collected Rs. ${collectedAmount} via ${collectedPaymentMethod}${
              deliveryNote ? ` (${deliveryNote})` : ""
            }`
          : `Picked up by rider ${session.name} — en route to customer`,
    });

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(nextStatus === "DELIVERED"
          ? {
              paymentStatus: "PAID",
              paymentMethod:
                collectedPaymentMethod === "CASH" ? "COD" : collectedPaymentMethod,
              collectedPaymentMethod,
              collectedAmount,
              deliveryNote,
            }
          : {}),
        statusHistory: JSON.stringify(history),
      },
      include: { items: true, branch: true },
    });

    // Auto-sync rider status
    if (nextStatus === "OUT_FOR_DELIVERY") {
      await prisma.rider.update({
        where: { id: session.id },
        data: { status: "ON_DELIVERY" },
      });
    } else if (nextStatus === "DELIVERED") {
      const remaining = await prisma.order.count({
        where: { riderId: session.id, status: "OUT_FOR_DELIVERY" },
      });
      if (remaining === 0) {
        await prisma.rider.update({
          where: { id: session.id },
          data: { status: "AVAILABLE" },
        });
      }
    }

    return jsonOk({ order: serializeOrder(updated) });
  } catch (err) {
    console.error("PATCH /api/v1/rider/orders/[id] failed:", err);
    return jsonError("Failed to update delivery status", 500);
  }
}
