import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, resolveAdminBranchScope } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { searchParams } = new URL(req.url);
    const scopeBranchId = resolveAdminBranchScope(session, searchParams.get("branchId"));
    const days = Math.min(Math.max(parseInt(searchParams.get("days") || "7", 10) || 7, 1), 90);

    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: since }, ...(scopeBranchId ? { branchId: scopeBranchId } : {}) },
      include: { items: true, branch: true },
      orderBy: { createdAt: "asc" },
    });

    const valid = orders.filter((o) => o.status !== "CANCELLED");
    const delivered = orders.filter((o) => o.status === "DELIVERED");

    // Daily series (zero-filled)
    const daily = new Map<string, { label: string; revenue: number; orders: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      daily.set(dayKey(d), {
        label: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        revenue: 0,
        orders: 0,
      });
    }
    const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0 }));
    for (const o of valid) {
      const row = daily.get(dayKey(o.createdAt));
      if (row) {
        row.revenue += o.total;
        row.orders += 1;
      }
      hourly[o.createdAt.getHours()].orders += 1;
    }

    // Collected payments by method (what riders / counter really received)
    const collected = { CASH: 0, CARD: 0, JAZZCASH: 0, EASYPAISA: 0 } as Record<string, number>;
    for (const o of delivered) {
      const m = (o.collectedPaymentMethod || (o.paymentMethod === "COD" ? "CASH" : o.paymentMethod)).toUpperCase();
      collected[m] = (collected[m] || 0) + (o.collectedAmount ?? o.total);
    }

    // Top items
    const items = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const o of valid)
      for (const i of o.items) {
        const p = items.get(i.productName) || { name: i.productName, quantity: 0, revenue: 0 };
        p.quantity += i.quantity;
        p.revenue += i.lineTotal;
        items.set(i.productName, p);
      }

    // Branch settlement
    const branchMap = new Map<
      string,
      {
        branchId: string;
        name: string;
        city: string;
        orders: number;
        revenue: number;
        delivered: number;
        cash: number;
        card: number;
        digital: number;
      }
    >();
    for (const o of valid) {
      const b = branchMap.get(o.branchId) || {
        branchId: o.branchId,
        name: o.branch.name,
        city: o.branch.city,
        orders: 0,
        revenue: 0,
        delivered: 0,
        cash: 0,
        card: 0,
        digital: 0,
      };
      b.orders += 1;
      b.revenue += o.total;
      if (o.status === "DELIVERED") {
        b.delivered += 1;
        const m = (o.collectedPaymentMethod || (o.paymentMethod === "COD" ? "CASH" : o.paymentMethod)).toUpperCase();
        const amt = o.collectedAmount ?? o.total;
        if (m === "CASH") b.cash += amt;
        else if (m === "CARD") b.card += amt;
        else b.digital += amt;
      }
      branchMap.set(o.branchId, b);
    }

    // Rider performance
    const riderMap = new Map<
      string,
      { name: string; deliveries: number; collected: number; ratingSum: number; ratings: number }
    >();
    for (const o of delivered) {
      if (!o.riderName) continue;
      const key = o.riderId || o.riderName;
      const r = riderMap.get(key) || { name: o.riderName, deliveries: 0, collected: 0, ratingSum: 0, ratings: 0 };
      r.deliveries += 1;
      r.collected += o.collectedAmount ?? o.total;
      if (o.rating) {
        r.ratingSum += o.rating;
        r.ratings += 1;
      }
      riderMap.set(key, r);
    }

    const rated = orders.filter((o) => o.rating);
    const revenue = valid.reduce((s, o) => s + o.total, 0);

    // Repeat customers
    const phones = new Map<string, number>();
    for (const o of valid) phones.set(o.customerPhone, (phones.get(o.customerPhone) || 0) + 1);

    return jsonOk({
      days,
      summary: {
        orders: valid.length,
        cancelled: orders.length - valid.length,
        revenue,
        avgOrderValue: valid.length ? Math.round(revenue / valid.length) : 0,
        avgRating: rated.length ? Math.round((rated.reduce((s, o) => s + (o.rating || 0), 0) / rated.length) * 10) / 10 : null,
        uniqueCustomers: phones.size,
        repeatCustomers: Array.from(phones.values()).filter((n) => n > 1).length,
      },
      daily: Array.from(daily.values()),
      hourly,
      collected,
      topItems: Array.from(items.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 8),
      branches: Array.from(branchMap.values()).sort((a, b) => b.revenue - a.revenue),
      riders: Array.from(riderMap.values())
        .map((r) => ({
          name: r.name,
          deliveries: r.deliveries,
          collected: r.collected,
          avgRating: r.ratings ? Math.round((r.ratingSum / r.ratings) * 10) / 10 : null,
        }))
        .sort((a, b) => b.deliveries - a.deliveries),
    });
  } catch (err) {
    console.error("GET /api/v1/admin/reports failed:", err);
    return jsonError("Failed to build report", 500);
  }
}
