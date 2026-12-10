import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeBranch } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  if (session.role !== "SUPER_ADMIN" && session.branchId !== id) {
    return jsonError("You can only manage your own branch", 403);
  }

  try {
    const body = await req.json();
    const updated = await prisma.branch.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.city !== undefined ? { city: String(body.city).trim() } : {}),
        ...(body.address !== undefined ? { address: String(body.address).trim() } : {}),
        ...(body.latitude !== undefined ? { latitude: Number(body.latitude) } : {}),
        ...(body.longitude !== undefined ? { longitude: Number(body.longitude) } : {}),
        ...(body.deliveryRadiusKm !== undefined
          ? { deliveryRadiusKm: Number(body.deliveryRadiusKm) }
          : {}),
        ...(body.phonePrimary !== undefined ? { phonePrimary: String(body.phonePrimary).trim() } : {}),
        ...(body.whatsappNumber !== undefined
          ? { whatsappNumber: String(body.whatsappNumber).trim() }
          : {}),
        ...(body.openingTime !== undefined ? { openingTime: String(body.openingTime).trim() } : {}),
        ...(body.closingTime !== undefined ? { closingTime: String(body.closingTime).trim() } : {}),
        ...(body.isOpen !== undefined ? { isOpen: Boolean(body.isOpen) } : {}),
        ...(body.isActive !== undefined && session.role === "SUPER_ADMIN"
          ? { isActive: Boolean(body.isActive) }
          : {}),
        ...(body.minOrderAmount !== undefined
          ? { minOrderAmount: Math.round(Number(body.minOrderAmount)) }
          : {}),
        ...(body.defaultDeliveryFee !== undefined
          ? { defaultDeliveryFee: Math.round(Number(body.defaultDeliveryFee)) }
          : {}),
        ...(body.deliveryTimeMins !== undefined
          ? { deliveryTimeMins: Math.round(Number(body.deliveryTimeMins)) }
          : {}),
      },
      include: {
        deliveryAreas: { orderBy: { sortOrder: "asc" } },
        _count: { select: { orders: true, riders: true, deliveryAreas: true } },
      },
    });

    return jsonOk({ branch: serializeBranch(updated) });
  } catch (err) {
    console.error("PATCH /api/v1/admin/branches/[id] failed:", err);
    return jsonError("Failed to update branch", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);
  if (session.role !== "SUPER_ADMIN") {
    return jsonError("Only Super Admin can remove branches", 403);
  }

  try {
    const { id } = await context.params;
    const orderCount = await prisma.order.count({ where: { branchId: id } });
    if (orderCount > 0) {
      await prisma.branch.update({ where: { id }, data: { isActive: false, isOpen: false } });
      return jsonOk({ archived: true });
    }
    await prisma.branch.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/v1/admin/branches/[id] failed:", err);
    return jsonError("Failed to remove branch", 500);
  }
}
