import type { Prisma } from "@prisma/client";
import type {
  AddonGroupDTO,
  BranchDTO,
  CategoryDTO,
  OrderDTO,
  OrderStatus,
  OrderType,
  PaymentMethod,
  ProductDTO,
  SelectedAddonDTO,
  StatusHistoryEntry,
} from "./types";

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: true;
    variants: true;
    addonGroups: {
      include: {
        addonGroup: {
          include: {
            options: true;
          };
        };
      };
    };
  };
}>;

export type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true; branch: true };
}>;

export type BranchWithAreas = Prisma.BranchGetPayload<{
  include: {
    deliveryAreas: true;
    _count: { select: { orders: true; riders: true; deliveryAreas: true } };
  };
}>;

export function serializeBranch(
  b: BranchWithAreas,
  extra?: { distanceKm?: number; inDeliveryRange?: boolean }
): BranchDTO {
  return {
    id: b.id,
    code: b.code,
    name: b.name,
    slug: b.slug,
    city: b.city,
    address: b.address,
    plusCode: b.plusCode,
    latitude: b.latitude,
    longitude: b.longitude,
    deliveryRadiusKm: b.deliveryRadiusKm,
    phonePrimary: b.phonePrimary,
    phoneSecondary: b.phoneSecondary,
    landline: b.landline,
    whatsappNumber: b.whatsappNumber,
    openingTime: b.openingTime,
    closingTime: b.closingTime,
    isOpen: b.isOpen,
    isActive: b.isActive,
    deliveryTimeMins: b.deliveryTimeMins,
    minOrderAmount: b.minOrderAmount,
    defaultDeliveryFee: b.defaultDeliveryFee,
    sortOrder: b.sortOrder,
    deliveryAreas: [...b.deliveryAreas]
      .sort((a, c) => a.sortOrder - c.sortOrder)
      .map((a) => ({
        id: a.id,
        branchId: a.branchId,
        name: a.name,
        deliveryFee: a.deliveryFee,
        estimatedMins: a.estimatedMins,
        isActive: a.isActive,
        sortOrder: a.sortOrder,
      })),
    _count: b._count,
    ...(extra || {}),
  };
}

export function serializeProduct(
  p: ProductWithRelations,
  branchStock?: { isAvailable: boolean; priceOverride: number | null }
): ProductDTO {
  const addonGroups: AddonGroupDTO[] = [...p.addonGroups]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((pag) => ({
      id: pag.addonGroup.id,
      name: pag.addonGroup.name,
      slug: pag.addonGroup.slug,
      description: pag.addonGroup.description,
      isRequired: pag.addonGroup.isRequired,
      minSelect: pag.addonGroup.minSelect,
      maxSelect: pag.addonGroup.maxSelect,
      sortOrder: pag.sortOrder,
      options: [...pag.addonGroup.options]
        .filter((o) => o.isAvailable)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((o) => ({
          id: o.id,
          name: o.name,
          priceDelta: o.priceDelta,
          isDefault: o.isDefault,
          isAvailable: o.isAvailable,
          sortOrder: o.sortOrder,
        })),
    }));

  const effectiveBasePrice = branchStock?.priceOverride ?? p.basePrice;
  const effectiveAvailable = p.isAvailable && (branchStock ? branchStock.isAvailable : true);

  return {
    id: p.id,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    name: p.name,
    slug: p.slug,
    description: p.description,
    imageUrl: p.imageUrl,
    basePrice: effectiveBasePrice,
    compareAtPrice: p.compareAtPrice,
    isFeatured: p.isFeatured,
    isPopular: p.isPopular,
    isDeal: p.isDeal,
    isSpicy: p.isSpicy,
    isAvailable: effectiveAvailable,
    branchAvailable: branchStock ? branchStock.isAvailable : true,
    badge: p.badge,
    sortOrder: p.sortOrder,
    variants: [...p.variants]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((v) => ({
        id: v.id,
        name: v.name,
        price: v.price,
        sortOrder: v.sortOrder,
        isDefault: v.isDefault,
      })),
    addonGroups,
  };
}

export function serializeCategories(
  categories: Array<
    Prisma.CategoryGetPayload<{
      include: {
        products: {
          include: {
            category: true;
            variants: true;
            addonGroups: {
              include: {
                addonGroup: {
                  include: {
                    options: true;
                  };
                };
              };
            };
          };
        };
      };
    }>
  >,
  branchStockMap?: Map<string, { isAvailable: boolean; priceOverride: number | null }>
): CategoryDTO[] {
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    icon: c.icon,
    imageUrl: c.imageUrl,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    products: c.products
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((p) => serializeProduct(p, branchStockMap?.get(p.id)))
      .filter((p) => p.isAvailable),
  }));
}

export function serializeOrder(o: OrderWithItems): OrderDTO {
  let history: StatusHistoryEntry[] = [];
  try {
    history = JSON.parse(o.statusHistory) as StatusHistoryEntry[];
  } catch {
    history = [];
  }

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    branchId: o.branchId,
    branchCode: o.branch?.code,
    branchName: o.branch?.name,
    branchCity: o.branch?.city,
    riderId: o.riderId,
    orderType: o.orderType as OrderType,
    status: o.status as OrderStatus,
    paymentMethod: o.paymentMethod as PaymentMethod,
    paymentStatus: o.paymentStatus as "UNPAID" | "PAID",
    paymentReference: o.paymentReference,
    collectedPaymentMethod: o.collectedPaymentMethod,
    collectedAmount: o.collectedAmount,
    deliveryNote: o.deliveryNote,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    altPhone: o.altPhone,
    deliveryArea: o.deliveryArea,
    deliveryAddress: o.deliveryAddress,
    landmark: o.landmark,
    customerLat: o.customerLat,
    customerLng: o.customerLng,
    distanceKm: o.distanceKm,
    notes: o.notes,
    riderName: o.riderName,
    riderPhone: o.riderPhone,
    couponCode: o.couponCode,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    discount: o.discount,
    tax: o.tax,
    total: o.total,
    source: o.source as "WEB" | "FLUTTER_APP" | "ADMIN",
    estimatedMins: o.estimatedMins,
    rating: o.rating,
    ratingComment: o.ratingComment,
    statusHistory: history,
    items: o.items.map((item) => {
      let addons: SelectedAddonDTO[] = [];
      try {
        addons = JSON.parse(item.selectedAddons) as SelectedAddonDTO[];
      } catch {
        addons = [];
      }
      return {
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        productImage: item.productImage,
        variantName: item.variantName,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        selectedAddons: addons,
        instructions: item.instructions,
        lineTotal: item.lineTotal,
      };
    }),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}
