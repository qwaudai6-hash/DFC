import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeOrder } from "@/lib/serializers";
import type { StatusHistoryEntry } from "@/lib/types";

export async function OPTIONS() {
  return corsOptions();
}

const VALID_STATUSES = new Set([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return jsonError("Order not found", 404);

    if (session.role !== "SUPER_ADMIN" && session.branchId !== existing.branchId) {
      return jsonError("Forbidden: This order belongs to another branch", 403);
    }

    let statusHistory: StatusHistoryEntry[] = [];
    try {
      statusHistory = JSON.parse(existing.statusHistory) as StatusHistoryEntry[];
    } catch {
      statusHistory = [];
    }

    let riderId = existing.riderId;
    let riderName = existing.riderName;
    let riderPhone = existing.riderPhone;

    // Assign Rider from branch's fleet roster
    if (body.riderId !== undefined) {
      if (!body.riderId) {
        riderId = null;
        riderName = null;
        riderPhone = null;
      } else {
        const rider = await prisma.rider.findUnique({ where: { id: String(body.riderId) } });
        if (!rider) return jsonError("Selected rider not found", 404);
        if (rider.branchId !== existing.branchId) {
          return jsonError("Cannot assign a rider from a different branch", 400);
        }
        riderId = rider.id;
        riderName = rider.name;
        riderPhone = rider.phone;
      }
    } else {
      if (body.riderName !== undefined) riderName = String(body.riderName || "") || null;
      if (body.riderPhone !== undefined) riderPhone = String(body.riderPhone || "") || null;
    }

    const nextStatus =
      body.status && VALID_STATUSES.has(String(body.status))
        ? String(body.status)
        : existing.status;

    if (nextStatus !== existing.status) {
      statusHistory.push({
        status: nextStatus as StatusHistoryEntry["status"],
        timestamp: new Date().toISOString(),
        note: body.statusNote
          ? String(body.statusNote)
          : nextStatus === "OUT_FOR_DELIVERY" && riderName
            ? `Dispatched with rider ${riderName} (${session.name})`
            : `Updated by ${session.name}`,
      });
    } else if (body.riderId && body.riderId !== existing.riderId && riderName) {
      statusHistory.push({
        status: existing.status as StatusHistoryEntry["status"],
        timestamp: new Date().toISOString(),
        note: `Assigned rider ${riderName}`,
      });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: nextStatus,
        riderId,
        riderName,
        riderPhone,
        paymentStatus:
          body.paymentStatus === "PAID" || body.paymentStatus === "UNPAID"
            ? body.paymentStatus
            : nextStatus === "DELIVERED"
              ? "PAID"
              : existing.paymentStatus,
        estimatedMins:
          body.estimatedMins !== undefined
            ? Number(body.estimatedMins) || existing.estimatedMins
            : existing.estimatedMins,
        statusHistory: JSON.stringify(statusHistory),
      },
      include: { items: true, branch: true },
    });

    // Auto-sync Rider Fleet Status
    if (riderId) {
      if (nextStatus === "OUT_FOR_DELIVERY") {
        await prisma.rider.update({
          where: { id: riderId },
          data: { status: "ON_DELIVERY" },
        });
      } else if (nextStatus === "DELIVERED" || nextStatus === "CANCELLED") {
        const stillOut = await prisma.order.count({
          where: { riderId, status: "OUT_FOR_DELIVERY" },
        });
        if (stillOut === 0) {
          await prisma.rider.update({
            where: { id: riderId },
            data: { status: "AVAILABLE" },
          });
        }
      }
    }

    return jsonOk({ order: serializeOrder(updated) });
  } catch (err) {
    console.error("PATCH /api/v1/admin/orders/[id] failed:", err);
    return jsonError("Failed to update order", 500);
  }
}
