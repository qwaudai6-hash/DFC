import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return jsonOk({ categories });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Category name is required", 400);

    const slug =
      String(body.slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now().toString(36).slice(-3);

    const count = await prisma.category.count();
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: String(body.description || "").trim(),
        icon: String(body.icon || "pizza"),
        imageUrl: String(body.imageUrl || "/images/pizza-tikka.jpg"),
        sortOrder: Number(body.sortOrder ?? count + 1),
        isActive: body.isActive !== false,
      },
    });
    return jsonOk({ category }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/categories failed:", err);
    return jsonError("Failed to create category", 500);
  }
}
