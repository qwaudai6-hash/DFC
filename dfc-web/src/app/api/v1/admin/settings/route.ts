import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, resolveAdminBranchScope } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const { searchParams } = new URL(req.url);
  const scopeBranchId = resolveAdminBranchScope(session, searchParams.get("branchId"));

  const [store, deliveryAreas, banners] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
    prisma.deliveryArea.findMany({
      where: scopeBranchId ? { branchId: scopeBranchId } : undefined,
      include: { branch: { select: { code: true, name: true, city: true } } },
      orderBy: [{ branchId: "asc" }, { sortOrder: "asc" }],
    }),
    prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return jsonOk({ store, deliveryAreas, banners });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();

    if (body.action === "UPSERT_AREA") {
      const name = String(body.name || "").trim();
      const targetBranchId =
        session.role !== "SUPER_ADMIN" && session.branchId
          ? session.branchId
          : String(body.branchId || "").trim();

      if (!name || !targetBranchId) {
        return jsonError("Area name and branch are required", 400);
      }

      const area = body.id
        ? await prisma.deliveryArea.update({
            where: { id: String(body.id) },
            data: {
              name,
              deliveryFee: Math.round(Number(body.deliveryFee || 0)),
              estimatedMins: Math.round(Number(body.estimatedMins || 30)),
              isActive: body.isActive !== false,
            },
          })
        : await prisma.deliveryArea.create({
            data: {
              branchId: targetBranchId,
              name,
              deliveryFee: Math.round(Number(body.deliveryFee || 100)),
              estimatedMins: Math.round(Number(body.estimatedMins || 35)),
              isActive: true,
              sortOrder: (await prisma.deliveryArea.count({ where: { branchId: targetBranchId } })) + 1,
            },
          });
      return jsonOk({ area });
    }

    if (body.action === "DELETE_AREA" && body.id) {
      const existing = await prisma.deliveryArea.findUnique({ where: { id: String(body.id) } });
      if (existing && session.role !== "SUPER_ADMIN" && session.branchId !== existing.branchId) {
        return jsonError("Forbidden", 403);
      }
      await prisma.deliveryArea.delete({ where: { id: String(body.id) } });
      return jsonOk({ deleted: true });
    }

    if (body.action === "UPSERT_BANNER") {
      const title = String(body.title || "").trim();
      if (!title) return jsonError("Banner title required", 400);
      const banner = body.id
        ? await prisma.banner.update({
            where: { id: String(body.id) },
            data: {
              title,
              subtitle: String(body.subtitle || "").trim(),
              badge: String(body.badge || "Featured").trim(),
              ctaText: String(body.ctaText || "Order Now").trim(),
              ctaCategorySlug: String(body.ctaCategorySlug || "hot-deals").trim(),
              imageUrl: String(body.imageUrl || "/images/hero-crown-crust.jpg").trim(),
              isActive: body.isActive !== false,
            },
          })
        : await prisma.banner.create({
            data: {
              title,
              subtitle: String(body.subtitle || "").trim(),
              badge: String(body.badge || "Featured").trim(),
              ctaText: String(body.ctaText || "Order Now").trim(),
              ctaCategorySlug: String(body.ctaCategorySlug || "hot-deals").trim(),
              imageUrl: String(body.imageUrl || "/images/hero-crown-crust.jpg").trim(),
              isActive: true,
              sortOrder: (await prisma.banner.count()) + 1,
            },
          });
      return jsonOk({ banner });
    }

    if (body.action === "DELETE_BANNER" && body.id) {
      await prisma.banner.delete({ where: { id: String(body.id) } });
      return jsonOk({ deleted: true });
    }

    const updated = await prisma.storeSettings.update({
      where: { id: "default" },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.tagline !== undefined ? { tagline: String(body.tagline).trim() } : {}),
        ...(body.address !== undefined ? { address: String(body.address).trim() } : {}),
        ...(body.phonePrimary !== undefined ? { phonePrimary: String(body.phonePrimary).trim() } : {}),
        ...(body.phoneSecondary !== undefined ? { phoneSecondary: String(body.phoneSecondary).trim() } : {}),
        ...(body.landline !== undefined ? { landline: String(body.landline).trim() } : {}),
        ...(body.whatsappNumber !== undefined ? { whatsappNumber: String(body.whatsappNumber).trim() } : {}),
        ...(body.openingTime !== undefined ? { openingTime: String(body.openingTime).trim() } : {}),
        ...(body.closingTime !== undefined ? { closingTime: String(body.closingTime).trim() } : {}),
        ...(body.isOpen !== undefined ? { isOpen: Boolean(body.isOpen) } : {}),
        ...(body.deliveryTimeMins !== undefined
          ? { deliveryTimeMins: Math.round(Number(body.deliveryTimeMins)) }
          : {}),
        ...(body.minOrderAmount !== undefined
          ? { minOrderAmount: Math.round(Number(body.minOrderAmount)) }
          : {}),
        ...(body.defaultDeliveryFee !== undefined
          ? { defaultDeliveryFee: Math.round(Number(body.defaultDeliveryFee)) }
          : {}),
        ...(body.taxPercent !== undefined ? { taxPercent: Math.round(Number(body.taxPercent)) } : {}),
        ...(body.announcementText !== undefined
          ? { announcementText: String(body.announcementText).trim() }
          : {}),
      },
    });

    return jsonOk({ store: updated });
  } catch (err) {
    console.error("PATCH /api/v1/admin/settings failed:", err);
    return jsonError("Failed to update settings", 500);
  }
}
