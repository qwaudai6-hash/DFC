import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonCached, jsonError } from "@/lib/cors";
import { serializeCategories } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const categorySlug = (searchParams.get("category") || "").trim();
    const branchId = (searchParams.get("branchId") || "").trim();

    const [categories, branchStocks] = await Promise.all([
      prisma.category.findMany({
        where: {
          isActive: true,
          ...(categorySlug ? { slug: categorySlug } : {}),
        },
        orderBy: { sortOrder: "asc" },
        include: {
          products: {
            where: { isAvailable: true },
            orderBy: { sortOrder: "asc" },
            include: {
              category: true,
              variants: { orderBy: { sortOrder: "asc" } },
              addonGroups: {
                orderBy: { sortOrder: "asc" },
                include: {
                  addonGroup: {
                    include: { options: { orderBy: { sortOrder: "asc" } } },
                  },
                },
              },
            },
          },
        },
      }),
      branchId
        ? prisma.branchProductStock.findMany({ where: { branchId } })
        : Promise.resolve([]),
    ]);

    const stockMap = new Map(
      branchStocks.map((s) => [
        s.productId,
        { isAvailable: s.isAvailable, priceOverride: s.priceOverride },
      ])
    );

    let serialized = serializeCategories(categories, stockMap).filter(
      (cat) => cat.products.length > 0
    );

    if (q) {
      serialized = serialized
        .map((cat) => ({
          ...cat,
          products: cat.products.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.description.toLowerCase().includes(q) ||
              (p.badge && p.badge.toLowerCase().includes(q)) ||
              cat.name.toLowerCase().includes(q)
          ),
        }))
        .filter((cat) => cat.products.length > 0);
    }

    const allProducts = serialized.flatMap((c) => c.products);
    const featured = allProducts.filter((p) => p.isFeatured);
    const popular = allProducts.filter((p) => p.isPopular);

    return jsonCached({
      branchId: branchId || null,
      categories: serialized,
      featured,
      popular,
      totalProducts: allProducts.length,
    });
  } catch (err) {
    console.error("GET /api/v1/menu failed:", err);
    return jsonError("Failed to load menu", 500);
  }
}
