import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, resolveAdminBranchScope } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeOrder } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const scopeBranchId = resolveAdminBranchScope(session, searchParams.get("branchId"));

    const orders = await prisma.order.findMany({
      where: {
        ...(scopeBranchId ? { branchId: scopeBranchId } : {}),
        ...(status && status !== "ALL" ? { status } : {}),
      },
      include: { items: true, branch: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    let serialized = orders.map(serializeOrder);
    if (q) {
      serialized = serialized.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          (o.branchName && o.branchName.toLowerCase().includes(q)) ||
          (o.deliveryArea && o.deliveryArea.toLowerCase().includes(q))
      );
    }

    return jsonOk({ orders: serialized });
  } catch (err) {
    console.error("GET /api/v1/admin/orders failed:", err);
    return jsonError("Failed to fetch orders", 500);
  }
}
