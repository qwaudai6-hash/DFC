import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeProduct } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return jsonError("Product not found", 404);

    if (Array.isArray(body.variants)) {
      await prisma.productVariant.deleteMany({ where: { productId: id } });
      const validVariants = body.variants
        .filter((v: { name?: string; price?: number }) => v.name && Number(v.price) > 0)
        .map((v: { name: string; price: number; isDefault?: boolean }, idx: number) => ({
          productId: id,
          name: String(v.name).trim(),
          price: Math.round(Number(v.price)),
          isDefault: Boolean(v.isDefault) || idx === 0,
          sortOrder: idx + 1,
        }));
      if (validVariants.length > 0) {
        await prisma.productVariant.createMany({ data: validVariants });
      }
    }

    if (Array.isArray(body.addonGroupIds)) {
      await prisma.productAddonGroup.deleteMany({ where: { productId: id } });
      const groupIds = body.addonGroupIds as string[];
      if (groupIds.length > 0) {
        await prisma.productAddonGroup.createMany({
          data: groupIds.map((addonGroupId, i) => ({
            productId: id,
            addonGroupId,
            sortOrder: i + 1,
          })),
        });
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        categoryId: body.categoryId ? String(body.categoryId) : existing.categoryId,
        name: body.name !== undefined ? String(body.name).trim() : existing.name,
        description:
          body.description !== undefined ? String(body.description).trim() : existing.description,
        imageUrl: body.imageUrl !== undefined ? String(body.imageUrl).trim() : existing.imageUrl,
        basePrice:
          body.basePrice !== undefined ? Math.round(Number(body.basePrice)) : existing.basePrice,
        compareAtPrice:
          body.compareAtPrice !== undefined
            ? body.compareAtPrice
              ? Math.round(Number(body.compareAtPrice))
              : null
            : existing.compareAtPrice,
        isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
        isPopular: body.isPopular !== undefined ? Boolean(body.isPopular) : existing.isPopular,
        isDeal: body.isDeal !== undefined ? Boolean(body.isDeal) : existing.isDeal,
        isSpicy: body.isSpicy !== undefined ? Boolean(body.isSpicy) : existing.isSpicy,
        isAvailable:
          body.isAvailable !== undefined ? Boolean(body.isAvailable) : existing.isAvailable,
        badge:
          body.badge !== undefined
            ? body.badge
              ? String(body.badge).trim()
              : null
            : existing.badge,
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

    return jsonOk({ product: serializeProduct(updated) });
  } catch (err) {
    console.error("PATCH /api/v1/admin/products/[id] failed:", err);
    return jsonError("Failed to update product", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { id } = await context.params;
    await prisma.product.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/v1/admin/products/[id] failed:", err);
    return jsonError("Failed to delete product", 500);
  }
}
