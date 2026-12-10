import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  if (session.role !== "SUPER_ADMIN" && session.branchId !== id) {
    return jsonError("Forbidden", 403);
  }

  const managers = await prisma.adminUser.findMany({
    where: { branchId: id },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  return jsonOk({ managers });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);
  if (session.role !== "SUPER_ADMIN") {
    return jsonError("Only Super Admin can create branch managers", 403);
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const password = String(body.password || "");
    const role = body.role === "KITCHEN" ? "KITCHEN" : "BRANCH_MANAGER";

    if (!email || !name || password.length < 6) {
      return jsonError("Name, valid email, and password (min 6 chars) are required", 400);
    }

    const manager = await prisma.adminUser.upsert({
      where: { email },
      update: { name, role, branchId: id, passwordHash: hashPassword(password) },
      create: { email, name, role, branchId: id, passwordHash: hashPassword(password) },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    return jsonOk({ manager }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/branches/[id]/managers failed:", err);
    return jsonError("Failed to save branch manager", 500);
  }
}
