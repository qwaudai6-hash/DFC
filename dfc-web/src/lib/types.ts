export interface BranchDTO {
  id: string;
  code: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  plusCode: string;
  latitude: number;
  longitude: number;
  deliveryRadiusKm: number;
  phonePrimary: string;
  phoneSecondary: string;
  landline: string;
  whatsappNumber: string;
  openingTime: string;
  closingTime: string;
  isOpen: boolean;
  isActive: boolean;
  deliveryTimeMins: number;
  minOrderAmount: number;
  defaultDeliveryFee: number;
  sortOrder: number;
  deliveryAreas?: DeliveryAreaDTO[];
  distanceKm?: number;
  inDeliveryRange?: boolean;
  _count?: {
    orders: number;
    riders: number;
    deliveryAreas: number;
  };
}

export interface RiderDTO {
  id: string;
  branchId: string;
  branchName?: string;
  branchCode?: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  status: "AVAILABLE" | "ON_DELIVERY" | "OFFLINE";
  isActive: boolean;
  activeOrdersCount?: number;
  completedOrdersCount?: number;
}

export interface StoreSettingsDTO {
  id: string;
  name: string;
  tagline: string;
  address: string;
  plusCode: string;
  phonePrimary: string;
  phoneSecondary: string;
  landline: string;
  whatsappNumber: string;
  socialHandle: string;
  openingTime: string;
  closingTime: string;
  isOpen: boolean;
  deliveryTimeMins: number;
  minOrderAmount: number;
  defaultDeliveryFee: number;
  taxPercent: number;
  announcementText: string;
}

export interface DeliveryAreaDTO {
  id: string;
  branchId: string;
  name: string;
  deliveryFee: number;
  estimatedMins: number;
  isActive: boolean;
  sortOrder: number;
}

export interface BannerDTO {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaText: string;
  ctaCategorySlug: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ProductVariantDTO {
  id: string;
  name: string;
  price: number;
  sortOrder: number;
  isDefault: boolean;
}

export interface AddonOptionDTO {
  id: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
  isAvailable: boolean;
  sortOrder: number;
}

export interface AddonGroupDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: AddonOptionDTO[];
}

export interface ProductDTO {
  id: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  basePrice: number;
  compareAtPrice: number | null;
  isFeatured: boolean;
  isPopular: boolean;
  isDeal: boolean;
  isSpicy: boolean;
  isAvailable: boolean;
  branchAvailable?: boolean;
  badge: string | null;
  sortOrder: number;
  variants: ProductVariantDTO[];
  addonGroups: AddonGroupDTO[];
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  products: ProductDTO[];
}

export interface SelectedAddonDTO {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceDelta: number;
}

export interface CartItemDTO {
  cartKey: string;
  productId: string;
  productName: string;
  productImage: string;
  variantId: string | null;
  variantName: string | null;
  baseUnitPrice: number;
  addonsTotal: number;
  unitPrice: number;
  quantity: number;
  selectedAddons: SelectedAddonDTO[];
  instructions: string;
}

export type OrderType = "DELIVERY" | "PICKUP" | "DINE_IN";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";
export type PaymentMethod = "COD" | "CARD" | "JAZZCASH" | "EASYPAISA" | "BANK";

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface OrderItemDTO {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  selectedAddons: SelectedAddonDTO[];
  instructions: string | null;
  lineTotal: number;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  branchId: string;
  branchCode?: string;
  branchName?: string;
  branchCity?: string;
  riderId: string | null;
  orderType: OrderType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: "UNPAID" | "PAID";
  paymentReference: string | null;
  collectedPaymentMethod?: string | null;
  collectedAmount?: number | null;
  deliveryNote?: string | null;
  customerName: string;
  customerPhone: string;
  altPhone: string | null;
  deliveryArea: string | null;
  deliveryAddress: string | null;
  landmark: string | null;
  customerLat: number | null;
  customerLng: number | null;
  distanceKm: number | null;
  notes: string | null;
  riderName: string | null;
  riderPhone: string | null;
  couponCode: string | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
  source: "WEB" | "FLUTTER_APP" | "ADMIN";
  estimatedMins: number;
  rating: number | null;
  ratingComment: string | null;
  statusHistory: StatusHistoryEntry[];
  items: OrderItemDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface CouponDTO {
  id: string;
  code: string;
  title: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; description: string; color: string; bg: string }
> = {
  PENDING: {
    label: "Order Placed",
    shortLabel: "Pending",
    description: "Received by your selected DFC branch — awaiting kitchen confirmation.",
    color: "text-amber-700",
    bg: "bg-amber-50 border-amber-200",
  },
  CONFIRMED: {
    label: "Confirmed",
    shortLabel: "Confirmed",
    description: "Branch kitchen has accepted your order.",
    color: "text-blue-700",
    bg: "bg-blue-50 border-blue-200",
  },
  PREPARING: {
    label: "Preparing",
    shortLabel: "In Kitchen",
    description: "Freshly hand-tossed & frying hot in the branch kitchen.",
    color: "text-orange-700",
    bg: "bg-orange-50 border-orange-200",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    shortLabel: "On the Way",
    description: "Assigned branch rider is heading directly to your pinned location.",
    color: "text-purple-700",
    bg: "bg-purple-50 border-purple-200",
  },
  DELIVERED: {
    label: "Delivered",
    shortLabel: "Delivered",
    description: "Order completed. Enjoy your meal from DFC!",
    color: "text-emerald-700",
    bg: "bg-emerald-50 border-emerald-200",
  },
  CANCELLED: {
    label: "Cancelled",
    shortLabel: "Cancelled",
    description: "This order was cancelled.",
    color: "text-rose-700",
    bg: "bg-rose-50 border-rose-200",
  },
};
