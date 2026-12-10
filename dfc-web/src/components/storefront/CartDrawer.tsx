"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPKR, type ProductDTO } from "@/lib/types";

interface CartDrawerProps {
  upsellProducts: ProductDTO[];
  onCheckout: () => void;
  onQuickAddProduct: (product: ProductDTO) => void;
}

export function CartDrawer({ upsellProducts, onCheckout, onQuickAddProduct }: CartDrawerProps) {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    orderType,
    setOrderType,
    selectedArea,
    updateQuantity,
    removeItem,
    subtotal,
    deliveryFee,
    discount,
    total,
    coupon,
    setCoupon,
    freeDeliveryThreshold,
  } = useCart();

  const [promoInput, setPromoInput] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  if (!isCartOpen) return null;

  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);
  const freeProgress = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));

  const applyPromoCode = async (rawCode?: string) => {
    const code = (rawCode ?? promoInput).trim().toUpperCase();
    if (!code) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/v1/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPromoError(data.error || "Invalid promo code");
        return;
      }
      setCoupon({
        code: data.code,
        title: data.title,
        discountType: data.discountType,
        discountValue: data.discountValue,
        discount: data.discount,
      });
      setPromoInput(data.code);
    } catch {
      setPromoError("Unable to verify promo code");
    } finally {
      setPromoLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        className="w-full max-w-[440px] h-full bg-white shadow-2xl flex flex-col animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
          <div>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Your Bag
            </h2>
            <p className="text-[12px] text-[#6e6e73] mt-0.5">
              {orderType === "PICKUP"
                ? "Counter Pickup · Delhi Mall, Pakpattan Chowk"
                : `Delivery · ${selectedArea?.name || "Depalpur"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center text-[#1d1d1f] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode toggle & Free delivery bar */}
        {items.length > 0 ? (
          <div className="px-6 pt-4 pb-3 border-b border-black/[0.05] space-y-3 bg-[#fbfbfd]">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#f0f0f3]">
              <button
                type="button"
                onClick={() => setOrderType("DELIVERY")}
                className={`py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  orderType === "DELIVERY" ? "bg-white text-[#1d1d1f] shadow-xs" : "text-[#6e6e73]"
                }`}
              >
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setOrderType("PICKUP")}
                className={`py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  orderType === "PICKUP" ? "bg-white text-[#1d1d1f] shadow-xs" : "text-[#6e6e73]"
                }`}
              >
                Pickup (Free)
              </button>
            </div>

            {orderType === "DELIVERY" ? (
              <div>
                <div className="flex items-center justify-between text-[12px] mb-1.5">
                  {remainingForFree === 0 ? (
                    <span className="font-medium text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Free Delivery unlocked!
                    </span>
                  ) : (
                    <span className="text-[#6e6e73]">
                      Add <strong className="text-[#1d1d1f] tabular-nums">{formatPKR(remainingForFree)}</strong> for Free Delivery
                    </span>
                  )}
                  <span className="text-[#86868b] tabular-nums">{freeProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-black/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      remainingForFree === 0 ? "bg-emerald-500" : "bg-[#111113]"
                    }`}
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-16 h-16 rounded-3xl bg-[#f5f5f7] flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-[#86868b]" />
              </div>
              <h3 className="text-[17px] font-semibold text-[#1d1d1f]">Your bag is empty</h3>
              <p className="text-[13px] text-[#6e6e73] mt-1.5 max-w-[260px]">
                Add Crown Crust pizzas, crispy Zinger burgers, or hot DFC deals to start your order.
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="mt-6 px-6 py-2.5 rounded-full bg-[#111113] text-white text-[13px] font-semibold cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex gap-3.5 pb-4 border-b border-black/[0.05] last:border-0"
                >
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 rounded-2xl object-cover bg-[#f5f5f7] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[14px] font-semibold text-[#1d1d1f] leading-snug">
                        {item.productName}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        className="text-[#86868b] hover:text-[#d71920] p-0.5 transition-colors cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {item.variantName ? (
                      <p className="text-[12px] text-[#6e6e73] mt-0.5">{item.variantName}</p>
                    ) : null}

                    {item.selectedAddons.length > 0 ? (
                      <p className="text-[11px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        {item.selectedAddons.map((a) => a.optionName).join(" · ")}
                      </p>
                    ) : null}

                    {item.instructions ? (
                      <p className="text-[11px] italic text-[#86868b] mt-0.5">
                        “{item.instructions}”
                      </p>
                    ) : null}

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-[#1d1d1f] tabular-nums">
                        {formatPKR(item.unitPrice * item.quantity)}
                      </span>
                      <div className="inline-flex items-center rounded-full bg-[#f5f5f7] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartKey, -1)}
                          className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-[13px] font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartKey, 1)}
                          className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Quick Upsell Strip */}
              {upsellProducts.length > 0 ? (
                <div className="pt-2">
                  <div className="text-[12px] font-semibold text-[#6e6e73] uppercase tracking-wider mb-2.5 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#d71920]" />
                    Complete Your Meal
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {upsellProducts.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onQuickAddProduct(p)}
                        className="shrink-0 w-[165px] p-2.5 rounded-2xl border border-black/[0.06] bg-[#fbfbfd] hover:border-black/15 text-left transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[12px] font-semibold text-[#1d1d1f] truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] font-medium text-[#d71920] tabular-nums">
                              +{formatPKR(p.basePrice)}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Promo Code Box */}
              <div className="pt-2">
                <div className="rounded-2xl bg-[#f5f5f7] p-3.5">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#6e6e73] shrink-0" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Promo code (e.g. DFC10)"
                      className="flex-1 bg-transparent text-[13px] font-medium text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none uppercase"
                    />
                    {coupon ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCoupon(null);
                          setPromoInput("");
                        }}
                        className="text-[12px] font-semibold text-[#d71920] cursor-pointer"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={promoLoading || !promoInput.trim()}
                        onClick={() => applyPromoCode()}
                        className="px-3.5 py-1.5 rounded-full bg-[#111113] text-white text-[12px] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        {promoLoading ? "..." : "Apply"}
                      </button>
                    )}
                  </div>

                  {coupon ? (
                    <p className="mt-2 text-[12px] text-emerald-700 font-medium">
                      ✓ {coupon.code} applied — saving {formatPKR(discount)}
                    </p>
                  ) : promoError ? (
                    <p className="mt-2 text-[12px] text-[#d71920]">{promoError}</p>
                  ) : (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {["DFC10", "WELCOME100", "FAMILY250"].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => applyPromoCode(c)}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-black/[0.06] text-[11px] font-semibold text-[#1d1d1f] hover:border-[#111113] transition-colors cursor-pointer"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Summary Footer */}
        {items.length > 0 ? (
          <div className="px-6 py-5 border-t border-black/[0.06] bg-white space-y-3">
            <div className="space-y-1.5 text-[13px] tabular-nums">
              <div className="flex justify-between text-[#6e6e73]">
                <span>Subtotal</span>
                <span className="text-[#1d1d1f] font-medium">{formatPKR(subtotal)}</span>
              </div>
              {orderType === "DELIVERY" ? (
                <div className="flex justify-between text-[#6e6e73]">
                  <span>Delivery Fee</span>
                  <span className={deliveryFee === 0 ? "text-emerald-700 font-semibold" : "text-[#1d1d1f] font-medium"}>
                    {deliveryFee === 0 ? "Free" : formatPKR(deliveryFee)}
                  </span>
                </div>
              ) : null}
              {discount > 0 ? (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Promo Discount</span>
                  <span>-{formatPKR(discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-2 border-t border-black/[0.06] text-[16px] font-semibold text-[#1d1d1f]">
                <span>Total</span>
                <span>{formatPKR(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                onCheckout();
              }}
              className="w-full py-3.5 px-6 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
