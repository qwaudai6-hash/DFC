import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeOrder } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const normalized = orderNumber.trim().toUpperCase();

    const order = await prisma.order.findUnique({
      where: { orderNumber: normalized },
      include: { items: true, branch: true },
    });

    if (!order) {
      return jsonError(`Order ${normalized} not found`, 404);
    }

    return jsonOk({
      order: serializeOrder(order),
      branch: order.branch
        ? {
            id: order.branch.id,
            code: order.branch.code,
            name: order.branch.name,
            city: order.branch.city,
            address: order.branch.address,
            latitude: order.branch.latitude,
            longitude: order.branch.longitude,
            phonePrimary: order.branch.phonePrimary,
            whatsappNumber: order.branch.whatsappNumber,
          }
        : null,
    });
  } catch (err) {
    console.error("GET /api/v1/orders/[orderNumber] failed:", err);
    return jsonError("Failed to fetch order status", 500);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const normalized = orderNumber.trim().toUpperCase();
    const body = await req.json();
    const rating = Math.round(Number(body.rating || 0));
    const ratingComment = body.comment ? String(body.comment).trim().slice(0, 300) : null;

    if (rating < 1 || rating > 5) {
      return jsonError("Rating must be between 1 and 5 stars", 400);
    }

    const order = await prisma.order.findUnique({ where: { orderNumber: normalized } });
    if (!order) return jsonError("Order not found", 404);

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { rating, ratingComment },
      include: { items: true, branch: true },
    });

    return jsonOk({ order: serializeOrder(updated) });
  } catch (err) {
    console.error("POST /api/v1/orders/[orderNumber] rating failed:", err);
    return jsonError("Failed to submit review", 500);
  }
}
