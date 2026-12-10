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
    const scopeBranchId = resolveAdminBranchScope(session, searchParams.get("branchId"));

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [orders, productCount, categoryCount, activeCouponCount, branches, riders, store] =
      await Promise.all([
        prisma.order.findMany({
          where: scopeBranchId ? { branchId: scopeBranchId } : undefined,
          include: { items: true, branch: true },
          orderBy: { createdAt: "desc" },
          take: 300,
        }),
        prisma.product.count(),
        prisma.category.count(),
        prisma.coupon.count({ where: { isActive: true } }),
        prisma.branch.findMany({
          where: scopeBranchId ? { id: scopeBranchId } : { isActive: true },
          orderBy: { sortOrder: "asc" },
          include: {
            orders: { select: { total: true, status: true } },
            riders: { select: { status: true, isActive: true } },
          },
        }),
        prisma.rider.findMany({
          where: scopeBranchId ? { branchId: scopeBranchId, isActive: true } : { isActive: true },
        }),
        prisma.storeSettings.findUnique({ where: { id: "default" } }),
      ]);

    const nonCancelled = orders.filter((o) => o.status !== "CANCELLED");
    const todayOrders = nonCancelled.filter((o) => o.createdAt >= startOfToday);
    const ratedOrders = orders.filter((o) => typeof o.rating === "number");

    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const todayRevenue = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const avgOrderValue =
      nonCancelled.length > 0 ? Math.round(totalRevenue / nonCancelled.length) : 0;
    const avgRating =
      ratedOrders.length > 0
        ? Math.round((ratedOrders.reduce((s, o) => s + (o.rating || 0), 0) / ratedOrders.length) * 10) /
          10
        : 4.8;

    const statusCounts: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PREPARING: 0,
      OUT_FOR_DELIVERY: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };
    const sourceCounts = { WEB: 0, FLUTTER_APP: 0, ADMIN: 0 };
    const itemTotals = new Map<string, { name: string; quantity: number; revenue: number }>();

    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      if (o.source === "FLUTTER_APP") sourceCounts.FLUTTER_APP += 1;
      else if (o.source === "ADMIN") sourceCounts.ADMIN += 1;
      else sourceCounts.WEB += 1;

      if (o.status !== "CANCELLED") {
        for (const item of o.items) {
          const prev = itemTotals.get(item.productName) || {
            name: item.productName,
            quantity: 0,
            revenue: 0,
          };
          prev.quantity += item.quantity;
          prev.revenue += item.lineTotal;
          itemTotals.set(item.productName, prev);
        }
      }
    }

    const topProducts = Array.from(itemTotals.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const dailyRevenue: Array<{ label: string; revenue: number; orders: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const dayOrders = nonCancelled.filter((o) => o.createdAt >= d && o.createdAt < next);
      dailyRevenue.push({
        label: d.toLocaleDateString("en-PK", { weekday: "short" }),
        revenue: dayOrders.reduce((s, o) => s + o.total, 0),
        orders: dayOrders.length,
      });
    }

    const branchBreakdown = branches.map((b) => {
      const valid = b.orders.filter((o) => o.status !== "CANCELLED");
      const active = b.orders.filter(
        (o) =>
          o.status === "PENDING" ||
          o.status === "CONFIRMED" ||
          o.status === "PREPARING" ||
          o.status === "OUT_FOR_DELIVERY"
      ).length;
      return {
        id: b.id,
        code: b.code,
        name: b.name,
        city: b.city,
        isOpen: b.isOpen,
        ordersCount: valid.length,
        activeOrdersCount: active,
        revenue: valid.reduce((s, o) => s + o.total, 0),
        ridersTotal: b.riders.filter((r) => r.isActive).length,
        ridersAvailable: b.riders.filter((r) => r.isActive && r.status === "AVAILABLE").length,
      };
    });

    const activeOrdersCount =
      statusCounts.PENDING +
      statusCounts.CONFIRMED +
      statusCounts.PREPARING +
      statusCounts.OUT_FOR_DELIVERY;

    return jsonOk({
      scopeBranchId,
      metrics: {
        totalRevenue,
        todayRevenue,
        totalOrders: orders.length,
        todayOrdersCount: todayOrders.length,
        activeOrdersCount,
        pendingOrdersCount: statusCounts.PENDING,
        avgOrderValue,
        avgRating,
        ratedOrdersCount: ratedOrders.length,
        productCount,
        categoryCount,
        activeCouponCount,
        ridersTotal: riders.length,
        ridersAvailable: riders.filter((r) => r.status === "AVAILABLE").length,
        ridersOnDelivery: riders.filter((r) => r.status === "ON_DELIVERY").length,
      },
      statusCounts,
      sourceCounts,
      topProducts,
      dailyRevenue,
      branchBreakdown,
      recentOrders: orders.slice(0, 8).map(serializeOrder),
      storeOpen: scopeBranchId
        ? branches[0]?.isOpen ?? true
        : store?.isOpen ?? true,
    });
  } catch (err) {
    console.error("GET /api/v1/admin/dashboard failed:", err);
    return jsonError("Failed to load dashboard analytics", 500);
  }
}
