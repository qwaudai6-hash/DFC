"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  BranchDTO,
  CartItemDTO,
  DeliveryAreaDTO,
  OrderType,
  SelectedAddonDTO,
} from "@/lib/types";

export interface UserGeoLocation {
  lat: number;
  lng: number;
  address?: string;
  distanceKm?: number;
}

interface AppliedCoupon {
  code: string;
  title: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  discount: number;
}

interface CartContextValue {
  items: CartItemDTO[];
  orderType: OrderType;
  selectedBranch: BranchDTO | null;
  selectedArea: DeliveryAreaDTO | null;
  userLocation: UserGeoLocation | null;
  coupon: AppliedCoupon | null;
  recentOrderNumbers: string[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  setOrderType: (type: OrderType) => void;
  setSelectedBranch: (branch: BranchDTO | null) => void;
  setSelectedArea: (area: DeliveryAreaDTO | null) => void;
  setUserLocation: (loc: UserGeoLocation | null) => void;
  addItem: (item: Omit<CartItemDTO, "cartKey">) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  setCoupon: (coupon: AppliedCoupon | null) => void;
  addRecentOrderNumber: (orderNumber: string) => void;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  itemCount: number;
  freeDeliveryThreshold: number;
}

const FREE_DELIVERY_THRESHOLD = 2000;
const STORAGE_KEY = "dfc_pakistan_cart_v2";
const ORDERS_KEY = "dfc_depalpur_orders_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function buildCartKey(
  productId: string,
  variantId: string | null,
  addons: SelectedAddonDTO[],
  instructions: string
): string {
  const addonKey = [...addons]
    .map((a) => a.optionId)
    .sort()
    .join(",");
  return `${productId}::${variantId || "base"}::${addonKey}::${instructions.trim().toLowerCase()}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItemDTO[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("DELIVERY");
  const [selectedBranch, setSelectedBranchState] = useState<BranchDTO | null>(null);
  const [selectedArea, setSelectedArea] = useState<DeliveryAreaDTO | null>(null);
  const [userLocation, setUserLocation] = useState<UserGeoLocation | null>(null);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [recentOrderNumbers, setRecentOrderNumbers] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.items)) setItems(parsed.items);
        if (parsed.orderType) setOrderType(parsed.orderType);
        if (parsed.selectedBranch) setSelectedBranchState(parsed.selectedBranch);
        if (parsed.selectedArea) setSelectedArea(parsed.selectedArea);
        if (parsed.userLocation) setUserLocation(parsed.userLocation);
      }
      const savedOrders = localStorage.getItem(ORDERS_KEY);
      if (savedOrders) {
        const parsedOrders = JSON.parse(savedOrders);
        if (Array.isArray(parsedOrders)) setRecentOrderNumbers(parsedOrders);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ items, orderType, selectedBranch, selectedArea, userLocation })
      );
    } catch {
      // Ignore quota errors
    }
  }, [items, orderType, selectedBranch, selectedArea, userLocation, hydrated]);

  const setSelectedBranch = useCallback((branch: BranchDTO | null) => {
    setSelectedBranchState(branch);
    if (branch?.deliveryAreas && branch.deliveryAreas.length > 0) {
      setSelectedArea((prev) =>
        prev && prev.branchId === branch.id ? prev : branch.deliveryAreas![0]
      );
    } else {
      setSelectedArea(null);
    }
  }, []);

  const addItem = useCallback((incoming: Omit<CartItemDTO, "cartKey">) => {
    const cartKey = buildCartKey(
      incoming.productId,
      incoming.variantId,
      incoming.selectedAddons,
      incoming.instructions
    );
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.cartKey === cartKey);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + incoming.quantity,
        };
        return updated;
      }
      return [...prev, { ...incoming, cartKey }];
    });
  }, []);

  const updateQuantity = useCallback((cartKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((cartKey: string) => {
    setItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const addRecentOrderNumber = useCallback((orderNumber: string) => {
    setRecentOrderNumbers((prev) => {
      const next = [orderNumber, ...prev.filter((o) => o !== orderNumber)].slice(0, 12);
      try {
        localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  const deliveryFee = useMemo(() => {
    if (orderType !== "DELIVERY" || items.length === 0) return 0;
    if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;
    return selectedArea?.deliveryFee ?? selectedBranch?.defaultDeliveryFee ?? 100;
  }, [orderType, items.length, subtotal, selectedArea, selectedBranch]);

  const discount = useMemo(() => {
    if (!coupon || subtotal === 0) return 0;
    if (coupon.discountType === "PERCENT") {
      return Math.min(Math.round((subtotal * coupon.discountValue) / 100), coupon.discount || subtotal);
    }
    return Math.min(coupon.discountValue, subtotal);
  }, [coupon, subtotal]);

  const total = Math.max(0, subtotal - discount + deliveryFee);
  const itemCount = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      orderType,
      selectedBranch,
      selectedArea,
      userLocation,
      coupon,
      recentOrderNumbers,
      isCartOpen,
      setIsCartOpen,
      setOrderType,
      setSelectedBranch,
      setSelectedArea,
      setUserLocation,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      setCoupon,
      addRecentOrderNumber,
      subtotal,
      deliveryFee,
      discount,
      total,
      itemCount,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    }),
    [
      items,
      orderType,
      selectedBranch,
      selectedArea,
      userLocation,
      coupon,
      recentOrderNumbers,
      isCartOpen,
      setSelectedBranch,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      addRecentOrderNumber,
      subtotal,
      deliveryFee,
      discount,
      total,
      itemCount,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
