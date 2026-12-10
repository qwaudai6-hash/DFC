import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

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
  const existing = await prisma.rider.findUnique({ where: { id } });
  if (!existing) return jsonError("Rider not found", 404);

  if (session.role !== "SUPER_ADMIN" && session.branchId !== existing.branchId) {
    return jsonError("Forbidden", 403);
  }

  try {
    const body = await req.json();
    const updated = await prisma.rider.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.phone !== undefined ? { phone: String(body.phone).trim() } : {}),
        ...(body.vehicleNumber !== undefined
          ? { vehicleNumber: String(body.vehicleNumber).trim().toUpperCase() }
          : {}),
        ...(body.password && String(body.password).length >= 4
          ? { passwordHash: hashPassword(String(body.password)) }
          : {}),
        ...(body.status !== undefined &&
        ["AVAILABLE", "ON_DELIVERY", "OFFLINE"].includes(String(body.status))
          ? { status: String(body.status) }
          : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
      },
      include: { branch: true },
    });

    return jsonOk({ rider: updated });
  } catch (err) {
    console.error("PATCH /api/v1/admin/riders/[id] failed:", err);
    return jsonError("Failed to update rider", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const existing = await prisma.rider.findUnique({ where: { id } });
  if (!existing) return jsonError("Rider not found", 404);
  if (session.role !== "SUPER_ADMIN" && session.branchId !== existing.branchId) {
    return jsonError("Forbidden", 403);
  }

  await prisma.rider.delete({ where: { id } });
  return jsonOk({ deleted: true });
}
