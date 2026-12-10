import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonCached, jsonError } from "@/lib/cors";
import { serializeBranch } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");

    const [settings, branches, banners] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      prisma.branch.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          deliveryAreas: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
          _count: { select: { orders: true, riders: true, deliveryAreas: true } },
        },
      }),
      prisma.banner.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    const serializedBranches = branches.map((b) => serializeBranch(b));
    const activeBranch =
      (branchId ? serializedBranches.find((b) => b.id === branchId) : null) ||
      serializedBranches[0] ||
      null;

    return jsonCached({
      store: settings,
      branch: activeBranch,
      branches: serializedBranches,
      deliveryAreas: activeBranch?.deliveryAreas || [],
      banners,
      freeDeliveryThreshold: 2000,
    });
  } catch (err) {
    console.error("GET /api/v1/store failed:", err);
    return jsonError("Failed to load store data", 500);
  }
}
