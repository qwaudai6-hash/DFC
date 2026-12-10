import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonCached, jsonError } from "@/lib/cors";
import { haversineDistanceKm } from "@/lib/geo";
import { serializeBranch } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const latRaw = searchParams.get("lat");
    const lngRaw = searchParams.get("lng");
    const cityFilter = (searchParams.get("city") || "").trim().toLowerCase();

    const branches = await prisma.branch.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        deliveryAreas: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
        _count: { select: { orders: true, riders: true, deliveryAreas: true } },
      },
    });

    const hasCoords =
      latRaw !== null &&
      lngRaw !== null &&
      !Number.isNaN(Number(latRaw)) &&
      !Number.isNaN(Number(lngRaw));

    const userLat = hasCoords ? Number(latRaw) : null;
    const userLng = hasCoords ? Number(lngRaw) : null;

    let serialized = branches.map((b) => {
      if (userLat !== null && userLng !== null) {
        const dist = haversineDistanceKm(userLat, userLng, b.latitude, b.longitude);
        return serializeBranch(b, {
          distanceKm: dist,
          inDeliveryRange: dist <= b.deliveryRadiusKm,
        });
      }
      return serializeBranch(b);
    });

    if (cityFilter) {
      serialized = serialized.filter((b) => b.city.toLowerCase() === cityFilter);
    }

    if (hasCoords) {
      serialized.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }

    const cities = Array.from(new Set(branches.map((b) => b.city)));

    return jsonCached({
      branches: serialized,
      cities,
      nearestBranch: serialized[0] || null,
    });
  } catch (err) {
    console.error("GET /api/v1/branches failed:", err);
    return jsonError("Failed to fetch branches", 500);
  }
}
