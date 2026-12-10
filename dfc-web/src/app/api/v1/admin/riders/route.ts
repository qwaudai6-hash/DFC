import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, hashPassword, resolveAdminBranchScope } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const { searchParams } = new URL(req.url);
  const scopeBranchId = resolveAdminBranchScope(session, searchParams.get("branchId"));

  const riders = await prisma.rider.findMany({
    where: scopeBranchId ? { branchId: scopeBranchId } : undefined,
    include: {
      branch: true,
      orders: { select: { status: true } },
    },
    orderBy: [{ branch: { sortOrder: "asc" } }, { name: "asc" }],
  });

  return jsonOk({
    riders: riders.map((r) => ({
      id: r.id,
      branchId: r.branchId,
      branchName: r.branch.name,
      branchCode: r.branch.code,
      name: r.name,
      phone: r.phone,
      vehicleNumber: r.vehicleNumber,
      status: r.status,
      isActive: r.isActive,
      activeOrdersCount: r.orders.filter(
        (o) => o.status === "OUT_FOR_DELIVERY" || o.status === "PREPARING"
      ).length,
      completedOrdersCount: r.orders.filter((o) => o.status === "DELIVERED").length,
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "Rider@123");
    const requestedBranchId = String(body.branchId || "").trim();
    const branchId =
      session.role !== "SUPER_ADMIN" && session.branchId
        ? session.branchId
        : requestedBranchId;

    if (!name || !phone || !branchId) {
      return jsonError("Rider name, phone, and branch are required", 400);
    }
    if (password.length < 4) {
      return jsonError("Rider login password must be at least 4 characters", 400);
    }

    const rider = await prisma.rider.create({
      data: {
        branchId,
        name,
        phone,
        vehicleNumber: String(body.vehicleNumber || "").trim().toUpperCase(),
        passwordHash: hashPassword(password),
        status: "AVAILABLE",
        isActive: true,
      },
      include: { branch: true },
    });

    return jsonOk(
      {
        rider: {
          id: rider.id,
          branchId: rider.branchId,
          branchName: rider.branch.name,
          branchCode: rider.branch.code,
          name: rider.name,
          phone: rider.phone,
          vehicleNumber: rider.vehicleNumber,
          status: rider.status,
          isActive: rider.isActive,
          activeOrdersCount: 0,
          completedOrdersCount: 0,
        },
      },
      201
    );
  } catch (err) {
    console.error("POST /api/v1/admin/riders failed:", err);
    return jsonError("Failed to add rider", 500);
  }
}
