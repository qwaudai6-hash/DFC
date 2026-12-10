import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, resolveAdminBranchScope } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeProduct } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { searchParams } = new URL(req.url);
    const scopeBranchId = resolveAdminBranchScope(session, searchParams.get("branchId"));

    const [products, categories, addonGroups, branchStocks] = await Promise.all([
      prisma.product.findMany({
        orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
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
      }),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.addonGroup.findMany({
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      }),
      scopeBranchId
        ? prisma.branchProductStock.findMany({ where: { branchId: scopeBranchId } })
        : Promise.resolve([]),
    ]);

    const stockMap = new Map(
      branchStocks.map((s) => [
        s.productId,
        { isAvailable: s.isAvailable, priceOverride: s.priceOverride },
      ])
    );

    return jsonOk({
      products: products.map((p) => serializeProduct(p, stockMap.get(p.id))),
      categories,
      addonGroups,
    });
  } catch (err) {
    console.error("GET /api/v1/admin/products failed:", err);
    return jsonError("Failed to fetch products", 500);
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const categoryId = String(body.categoryId || "").trim();
    const basePrice = Math.max(0, Math.round(Number(body.basePrice || 0)));

    if (!name || !categoryId || basePrice <= 0) {
      return jsonError("Name, category, and valid price are required", 400);
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const variants = Array.isArray(body.variants)
      ? body.variants
          .filter((v: { name?: string; price?: number }) => v.name && Number(v.price) > 0)
          .map((v: { name: string; price: number; isDefault?: boolean }, idx: number) => ({
            name: String(v.name).trim(),
            price: Math.round(Number(v.price)),
            isDefault: Boolean(v.isDefault) || idx === 0,
            sortOrder: idx + 1,
          }))
      : [];

    const addonGroupIds = Array.isArray(body.addonGroupIds)
      ? (body.addonGroupIds as string[])
      : [];

    const created = await prisma.product.create({
      data: {
        categoryId,
        name,
        slug,
        description: String(body.description || "").trim(),
        imageUrl: String(body.imageUrl || "/images/pizza-tikka.jpg").trim(),
        basePrice,
        compareAtPrice: body.compareAtPrice ? Math.round(Number(body.compareAtPrice)) : null,
        isFeatured: Boolean(body.isFeatured),
        isPopular: Boolean(body.isPopular),
        isDeal: Boolean(body.isDeal),
        isSpicy: Boolean(body.isSpicy),
        isAvailable: body.isAvailable !== false,
        badge: body.badge ? String(body.badge).trim() : null,
        sortOrder: Number(body.sortOrder || 99),
        variants: variants.length > 0 ? { create: variants } : undefined,
        addonGroups:
          addonGroupIds.length > 0
            ? {
                create: addonGroupIds.map((addonGroupId, i) => ({
                  addonGroupId,
                  sortOrder: i + 1,
                })),
              }
            : undefined,
      },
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
    });

    return jsonOk({ product: serializeProduct(created) }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/products failed:", err);
    return jsonError("Failed to create product", 500);
  }
}
