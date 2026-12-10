import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";
import { haversineDistanceKm } from "@/lib/geo";
import { serializeOrder } from "@/lib/serializers";
import type { SelectedAddonDTO } from "@/lib/types";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(`orders-lookup:${getClientIp(req)}`, 25, 10 * 60_000);
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterSec);

  try {
    const { searchParams } = new URL(req.url);
    const phone = (searchParams.get("phone") || "").replace(/[^0-9]/g, "");
    if (!phone || phone.length < 7) {
      return jsonError("Valid phone number required", 400);
    }

    const tail = phone.slice(-9);
    const searchTail = phone.slice(-7);
    const orders = await prisma.order.findMany({
      where: { customerPhone: { contains: searchTail } },
      include: { items: true, branch: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const matched = orders
      .filter((o) => o.customerPhone.replace(/[^0-9]/g, "").endsWith(tail))
      .map(serializeOrder);

    return jsonOk({ orders: matched });
  } catch (err) {
    console.error("GET /api/v1/orders failed:", err);
    return jsonError("Failed to fetch orders", 500);
  }
}

interface IncomingOrderItem {
  productId: string;
  variantId?: string | null;
  quantity: number;
  selectedOptionIds?: string[];
  instructions?: string;
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`orders-create:${getClientIp(req)}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return rateLimitedResponse(rl.retryAfterSec, "Too many order submissions. Please wait a few minutes.");
  }

  try {
    const body = await req.json();
    const rawOrderType = String(body.orderType || "DELIVERY").toUpperCase();
    const orderType = (["DELIVERY", "PICKUP", "DINE_IN"].includes(rawOrderType)
      ? rawOrderType
      : "DELIVERY") as "DELIVERY" | "PICKUP" | "DINE_IN";
    const rawPayMethod = String(body.paymentMethod || "COD").toUpperCase();
    const paymentMethod = (["COD", "CARD", "JAZZCASH", "EASYPAISA", "BANK"].includes(rawPayMethod)
      ? rawPayMethod
      : "COD") as "COD" | "CARD" | "JAZZCASH" | "EASYPAISA" | "BANK";
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const altPhone = body.altPhone ? String(body.altPhone).trim() : null;
    const deliveryAreaName = body.deliveryArea ? String(body.deliveryArea).trim() : null;
    const deliveryAddress = body.deliveryAddress ? String(body.deliveryAddress).trim() : null;
    const landmark = body.landmark ? String(body.landmark).trim() : null;
    const notes = body.notes ? String(body.notes).trim() : null;
    const paymentReference = body.paymentReference ? String(body.paymentReference).trim() : null;
    const couponCodeRaw = body.couponCode ? String(body.couponCode).trim().toUpperCase() : null;
    const requestedBranchId = body.branchId ? String(body.branchId).trim() : null;
    const customerLat =
      body.customerLat !== undefined && body.customerLat !== null && !Number.isNaN(Number(body.customerLat))
        ? Number(body.customerLat)
        : null;
    const customerLng =
      body.customerLng !== undefined && body.customerLng !== null && !Number.isNaN(Number(body.customerLng))
        ? Number(body.customerLng)
        : null;

    const sourceHeader = req.headers.get("x-client-source");
    const source =
      body.source === "FLUTTER_APP" || sourceHeader === "FLUTTER_APP"
        ? "FLUTTER_APP"
        : body.source === "ADMIN"
          ? "ADMIN"
          : "WEB";

    const rawItems = Array.isArray(body.items) ? (body.items as IncomingOrderItem[]) : [];

    if (!customerName || customerName.length < 2) {
      return jsonError("Please provide your full name", 400);
    }
    if (!customerPhone || customerPhone.replace(/[^0-9]/g, "").length < 10) {
      return jsonError("Please provide a valid Pakistani mobile number", 400);
    }
    if (orderType === "DELIVERY" && (!deliveryAddress || deliveryAddress.length < 5)) {
      return jsonError("Please enter your delivery address", 400);
    }
    if (rawItems.length === 0) {
      return jsonError("Your cart is empty", 400);
    }

    // Resolve target Branch: explicit branchId -> nearest by GPS -> primary active branch
    const activeBranches = await prisma.branch.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { deliveryAreas: { where: { isActive: true } } },
    });

    if (activeBranches.length === 0) {
      return jsonError("No active DFC branch is currently available", 400);
    }

    let branch = requestedBranchId
      ? activeBranches.find((b) => b.id === requestedBranchId) || null
      : null;

    if (!branch && customerLat !== null && customerLng !== null) {
      branch = [...activeBranches].sort(
        (a, b) =>
          haversineDistanceKm(customerLat, customerLng, a.latitude, a.longitude) -
          haversineDistanceKm(customerLat, customerLng, b.latitude, b.longitude)
      )[0];
    }
    if (!branch) {
      branch = activeBranches[0];
    }

    if (!branch.isOpen) {
      return jsonError(
        `${branch.name} is currently closed. Hours: ${branch.openingTime} – ${branch.closingTime}.`,
        400
      );
    }

    const distanceKm =
      customerLat !== null && customerLng !== null
        ? haversineDistanceKm(customerLat, customerLng, branch.latitude, branch.longitude)
        : null;

    const [store, products, branchStocks] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      prisma.product.findMany({
        where: { id: { in: rawItems.map((i) => i.productId) } },
        include: {
          variants: true,
          addonGroups: {
            include: {
              addonGroup: { include: { options: true } },
            },
          },
        },
      }),
      prisma.branchProductStock.findMany({
        where: { branchId: branch.id, productId: { in: rawItems.map((i) => i.productId) } },
      }),
    ]);

    const productMap = new Map(products.map((p) => [p.id, p]));
    const stockMap = new Map(branchStocks.map((s) => [s.productId, s]));
    let subtotal = 0;

    const preparedItems: Array<{
      productId: string;
      productName: string;
      productImage: string;
      variantName: string | null;
      unitPrice: number;
      quantity: number;
      selectedAddons: string;
      instructions: string | null;
      lineTotal: number;
    }> = [];

    for (const item of rawItems) {
      const product = productMap.get(item.productId);
      const bStock = stockMap.get(item.productId);
      if (!product || !product.isAvailable || (bStock && !bStock.isAvailable)) {
        return jsonError(
          `An item in your cart is currently out of stock at ${branch.name}`,
          400
        );
      }

      const qty = Math.max(1, Math.min(25, Math.floor(Number(item.quantity) || 1)));
      let baseUnitPrice = bStock?.priceOverride ?? product.basePrice;
      let variantName: string | null = null;

      if (product.variants.length > 0) {
        const chosenVariant =
          product.variants.find((v) => v.id === item.variantId) ||
          product.variants.find((v) => v.isDefault) ||
          product.variants[0];
        baseUnitPrice = chosenVariant.price;
        variantName = chosenVariant.name;
      }

      const optionIds = new Set(item.selectedOptionIds || []);
      const selectedAddons: SelectedAddonDTO[] = [];
      let addonsDelta = 0;

      for (const pag of product.addonGroups) {
        const group = pag.addonGroup;
        for (const opt of group.options) {
          if (optionIds.has(opt.id) && opt.isAvailable) {
            selectedAddons.push({
              groupId: group.id,
              groupName: group.name,
              optionId: opt.id,
              optionName: opt.name,
              priceDelta: opt.priceDelta,
            });
            addonsDelta += opt.priceDelta;
          }
        }
      }

      const unitPrice = baseUnitPrice + addonsDelta;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      preparedItems.push({
        productId: product.id,
        productName: product.name,
        productImage: product.imageUrl,
        variantName,
        unitPrice,
        quantity: qty,
        selectedAddons: JSON.stringify(selectedAddons),
        instructions: item.instructions ? String(item.instructions).trim().slice(0, 240) : null,
        lineTotal,
      });
    }

    if (orderType === "DELIVERY" && subtotal < branch.minOrderAmount) {
      return jsonError(
        `Minimum delivery order for ${branch.name} is Rs. ${branch.minOrderAmount}`,
        400
      );
    }

    const areaRecord = deliveryAreaName
      ? branch.deliveryAreas.find((a) => a.name === deliveryAreaName) || null
      : null;

    let deliveryFee = 0;
    let estimatedMins = branch.deliveryTimeMins;
    if (orderType === "DELIVERY") {
      const baseFee = areaRecord?.deliveryFee ?? branch.defaultDeliveryFee;
      deliveryFee = subtotal >= 2000 ? 0 : baseFee;
      estimatedMins = areaRecord?.estimatedMins ?? branch.deliveryTimeMins;
    } else {
      estimatedMins = 20;
    }

    let discount = 0;
    let appliedCouponCode: string | null = null;
    if (couponCodeRaw) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCodeRaw } });
      if (
        coupon &&
        coupon.isActive &&
        (!coupon.expiresAt || coupon.expiresAt.getTime() >= Date.now()) &&
        (coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit) &&
        subtotal >= coupon.minOrderAmount
      ) {
        discount =
          coupon.discountType === "PERCENT"
            ? Math.round((subtotal * coupon.discountValue) / 100)
            : coupon.discountValue;
        if (coupon.maxDiscount !== null) {
          discount = Math.min(discount, coupon.maxDiscount);
        }
        discount = Math.min(discount, subtotal);
        appliedCouponCode = coupon.code;
        await prisma.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }
    }

    const taxPercent = store?.taxPercent ?? 0;
    const tax = taxPercent > 0 ? Math.round(((subtotal - discount) * taxPercent) / 100) : 0;
    const total = Math.max(0, subtotal - discount + deliveryFee + tax);

    // Generate collision-proof sequential DFC order number (safe after deletions & concurrent orders)
    const latestOrder = await prisma.order.findFirst({
      orderBy: { createdAt: "desc" },
      select: { orderNumber: true },
    });
    const lastNumeric = latestOrder?.orderNumber
      ? parseInt(latestOrder.orderNumber.replace(/[^0-9]/g, ""), 10)
      : 1000;
    const baseNum = Number.isFinite(lastNumeric) && lastNumeric >= 1000 ? lastNumeric + 1 : 1001;

    let order = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidateNumber = `DFC-${baseNum + attempt}`;
      try {
        order = await prisma.order.create({
          data: {
            orderNumber: candidateNumber,
            branchId: branch.id,
            orderType,
            status: "PENDING",
            paymentMethod,
            paymentStatus: "UNPAID",
            paymentReference,
            customerName,
            customerPhone,
            altPhone,
            deliveryArea: orderType === "DELIVERY" ? deliveryAreaName : null,
            deliveryAddress: orderType === "DELIVERY" ? deliveryAddress : null,
            landmark: orderType === "DELIVERY" ? landmark : null,
            customerLat,
            customerLng,
            distanceKm,
            notes,
            couponCode: appliedCouponCode,
            subtotal,
            deliveryFee,
            discount,
            tax,
            total,
            source,
            estimatedMins,
            statusHistory: JSON.stringify([
              {
                status: "PENDING",
                timestamp: new Date().toISOString(),
                note: `Routed to ${branch.name} (${branch.code}) via ${
                  source === "FLUTTER_APP" ? "DFC Mobile App" : "DFC Website"
                }`,
              },
            ]),
            items: { create: preparedItems },
          },
          include: { items: true, branch: true },
        });
        break;
      } catch (createErr: unknown) {
        const code = (createErr as { code?: string })?.code;
        if (code === "P2002" && attempt < 4) continue;
        throw createErr;
      }
    }

    if (!order) {
      return jsonError("Could not allocate order number. Please retry.", 500);
    }

    return jsonOk({ order: serializeOrder(order) }, 201);
  } catch (err) {
    console.error("POST /api/v1/orders failed:", err);
    return jsonError("Could not place your order. Please try again.", 500);
  }
}
