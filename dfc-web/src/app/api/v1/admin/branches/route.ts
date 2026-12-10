import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, hashPassword, resolveAdminBranchScope } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { serializeBranch } from "@/lib/serializers";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  const scopeBranchId = resolveAdminBranchScope(session, null);
  const branches = await prisma.branch.findMany({
    where: scopeBranchId ? { id: scopeBranchId } : undefined,
    orderBy: { sortOrder: "asc" },
    include: {
      deliveryAreas: { orderBy: { sortOrder: "asc" } },
      _count: { select: { orders: true, riders: true, deliveryAreas: true } },
    },
  });

  return jsonOk({ branches: branches.map((b) => serializeBranch(b)) });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);
  if (session.role !== "SUPER_ADMIN") {
    return jsonError("Only Super Admin can create new branches", 403);
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const city = String(body.city || "").trim();
    const address = String(body.address || "").trim();
    const phonePrimary = String(body.phonePrimary || "").trim();
    if (!name || !city || !address || !phonePrimary) {
      return jsonError("Name, city, address, and primary phone are required", 400);
    }

    const count = await prisma.branch.count();
    const code = String(body.code || `BR-0${count + 1}`).trim().toUpperCase();
    const slug = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${Date.now().toString(36).slice(-3)}`;

    const whatsappRaw = String(body.whatsappNumber || phonePrimary).replace(/[^0-9]/g, "");
    const whatsappNumber = whatsappRaw.startsWith("0") ? `92${whatsappRaw.slice(1)}` : whatsappRaw;

    const branch = await prisma.branch.create({
      data: {
        code,
        name,
        slug,
        city,
        address,
        plusCode: String(body.plusCode || "").trim(),
        latitude: Number(body.latitude || 30.6737),
        longitude: Number(body.longitude || 73.6488),
        deliveryRadiusKm: Number(body.deliveryRadiusKm || 12),
        phonePrimary,
        phoneSecondary: String(body.phoneSecondary || "").trim(),
        landline: String(body.landline || "").trim(),
        whatsappNumber,
        openingTime: String(body.openingTime || "10:00 AM"),
        closingTime: String(body.closingTime || "01:00 AM"),
        deliveryTimeMins: Math.round(Number(body.deliveryTimeMins || 35)),
        minOrderAmount: Math.round(Number(body.minOrderAmount || 350)),
        defaultDeliveryFee: Math.round(Number(body.defaultDeliveryFee || 100)),
        sortOrder: count + 1,
        deliveryAreas: {
          create: [
            {
              name: `${city} Main City Center`,
              deliveryFee: Math.round(Number(body.defaultDeliveryFee || 100)),
              estimatedMins: Math.round(Number(body.deliveryTimeMins || 30)),
              sortOrder: 1,
            },
          ],
        },
      },
      include: {
        deliveryAreas: true,
        _count: { select: { orders: true, riders: true, deliveryAreas: true } },
      },
    });

    // Optional instant Branch Manager account provisioning
    const managerEmail = body.managerEmail ? String(body.managerEmail).trim().toLowerCase() : "";
    const managerPassword = body.managerPassword ? String(body.managerPassword) : "";
    if (managerEmail && managerPassword.length >= 6) {
      await prisma.adminUser.upsert({
        where: { email: managerEmail },
        update: { branchId: branch.id, role: "BRANCH_MANAGER" },
        create: {
          email: managerEmail,
          name: `${city} Branch Manager`,
          role: "BRANCH_MANAGER",
          branchId: branch.id,
          passwordHash: hashPassword(managerPassword),
        },
      });
    }

    return jsonOk({ branch: serializeBranch(branch) }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/branches failed:", err);
    return jsonError("Failed to create branch (code may already exist)", 400);
  }
}
