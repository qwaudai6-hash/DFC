"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Flame, Minus, Plus, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  formatPKR,
  type AddonGroupDTO,
  type ProductDTO,
  type SelectedAddonDTO,
} from "@/lib/types";

interface ProductCustomizeModalProps {
  product: ProductDTO | null;
  onClose: () => void;
}

export function ProductCustomizeModal({ product, onClose }: ProductCustomizeModalProps) {
  const { addItem, setIsCartOpen } = useCart();

  const [variantId, setVariantId] = useState<string | null>(null);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [instructions, setInstructions] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    const defaultVariant =
      product.variants.find((v) => v.isDefault) || product.variants[0] || null;
    setVariantId(defaultVariant ? defaultVariant.id : null);

    const initialGroups: Record<string, string[]> = {};
    for (const g of product.addonGroups) {
      if (g.isRequired) {
        const defOpt = g.options.find((o) => o.isDefault) || g.options[0];
        initialGroups[g.id] = defOpt ? [defOpt.id] : [];
      } else {
        initialGroups[g.id] = [];
      }
    }
    setSelectedByGroup(initialGroups);
    setInstructions("");
    setQuantity(1);
  }, [product]);

  const activeVariant = useMemo(() => {
    if (!product || product.variants.length === 0) return null;
    return product.variants.find((v) => v.id === variantId) || product.variants[0];
  }, [product, variantId]);

  const selectedAddons = useMemo<SelectedAddonDTO[]>(() => {
    if (!product) return [];
    const list: SelectedAddonDTO[] = [];
    for (const group of product.addonGroups) {
      const chosenIds = new Set(selectedByGroup[group.id] || []);
      for (const opt of group.options) {
        if (chosenIds.has(opt.id)) {
          list.push({
            groupId: group.id,
            groupName: group.name,
            optionId: opt.id,
            optionName: opt.name,
            priceDelta: opt.priceDelta,
          });
        }
      }
    }
    return list;
  }, [product, selectedByGroup]);

  if (!product) return null;

  const baseUnitPrice = activeVariant ? activeVariant.price : product.basePrice;
  const addonsTotal = selectedAddons.reduce((s, a) => s + a.priceDelta, 0);
  const unitPrice = baseUnitPrice + addonsTotal;
  const lineTotal = unitPrice * quantity;

  const missingRequiredGroup = product.addonGroups.find((g) => {
    if (!g.isRequired) return false;
    const count = (selectedByGroup[g.id] || []).length;
    return count < Math.max(1, g.minSelect);
  });

  const handleToggleOption = (group: AddonGroupDTO, optionId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] || [];
      if (group.maxSelect === 1) {
        if (current.includes(optionId) && !group.isRequired) {
          return { ...prev, [group.id]: [] };
        }
        return { ...prev, [group.id]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= group.maxSelect) {
        return prev;
      }
      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  const handleAddToCart = () => {
    if (missingRequiredGroup) return;
    addItem({
      productId: product.id,
      productName: product.name,
      productImage: product.imageUrl,
      variantId: activeVariant?.id ?? null,
      variantName: activeVariant?.name ?? null,
      baseUnitPrice,
      addonsTotal,
      unitPrice,
      quantity,
      selectedAddons,
      instructions: instructions.trim(),
    });
    onClose();
    setIsCartOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[580px] max-h-[92vh] bg-white rounded-t-[30px] sm:rounded-[30px] shadow-2xl overflow-hidden flex flex-col animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Image */}
        <div className="relative h-52 sm:h-60 bg-[#f5f5f7] shrink-0">
          <img
            src={product.imageUrl}
            alt={product.name}
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 hover:bg-white backdrop-blur-md flex items-center justify-center text-[#1d1d1f] shadow-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="flex items-center gap-2 mb-1.5">
              {product.badge ? (
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-semibold">
                  {product.badge}
                </span>
              ) : null}
              {product.isSpicy ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#d71920] text-[11px] font-semibold">
                  <Flame className="w-3 h-3" /> Spicy
                </span>
              ) : null}
            </div>
            <h2 className="text-[22px] sm:text-[25px] font-semibold tracking-[-0.025em] leading-tight">
              {product.name}
            </h2>
          </div>
        </div>

        {/* Scrollable Customization Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <p className="text-[14px] text-[#6e6e73] leading-relaxed">{product.description}</p>

          {/* Size / Variant Selection */}
          {product.variants.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#1d1d1f] tracking-[-0.015em]">
                    Choose Size
                  </h3>
                  <p className="text-[12px] text-[#6e6e73]">Select portion size</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#111113] text-white text-[11px] font-medium">
                  Required
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {product.variants.map((variant) => {
                  const selected = activeVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setVariantId(variant.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? "border-[#111113] bg-[#f5f5f7] shadow-xs"
                          : "border-black/[0.08] hover:border-black/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[#1d1d1f]">
                          {variant.name}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center ${
                            selected ? "bg-[#111113] text-white" : "border border-black/20"
                          }`}
                        >
                          {selected ? <Check className="w-2.5 h-2.5" /> : null}
                        </span>
                      </div>
                      <div className="mt-1 text-[13px] font-medium text-[#6e6e73] tabular-nums">
                        {formatPKR(variant.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Add-on Groups (Crust, Deal Flavors, Drinks, Toppings, Dips) */}
          {product.addonGroups.map((group) => {
            const chosen = selectedByGroup[group.id] || [];
            return (
              <div key={group.id} className="pt-1 border-t border-black/[0.05]">
                <div className="flex items-center justify-between mb-3 pt-4">
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#1d1d1f] tracking-[-0.015em]">
                      {group.name}
                    </h3>
                    <p className="text-[12px] text-[#6e6e73]">
                      {group.description ||
                        (group.maxSelect === 1
                          ? "Select 1 option"
                          : `Choose up to ${group.maxSelect}`)}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      group.isRequired
                        ? "bg-[#111113] text-white"
                        : "bg-[#f5f5f7] text-[#6e6e73]"
                    }`}
                  >
                    {group.isRequired ? "Required" : `Optional · max ${group.maxSelect}`}
                  </span>
                </div>

                <div className="space-y-2">
                  {group.options.map((opt) => {
                    const isChecked = chosen.includes(opt.id);
                    const isLimitReached =
                      group.maxSelect > 1 && !isChecked && chosen.length >= group.maxSelect;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isLimitReached}
                        onClick={() => handleToggleOption(group, opt.id)}
                        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          isChecked
                            ? "border-[#111113] bg-[#f5f5f7]/80"
                            : "border-black/[0.07] hover:border-black/15"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 h-5 flex items-center justify-center shrink-0 transition-colors ${
                              group.maxSelect === 1 ? "rounded-full" : "rounded-md"
                            } ${
                              isChecked
                                ? "bg-[#111113] text-white"
                                : "border border-black/20 bg-white"
                            }`}
                          >
                            {isChecked ? <Check className="w-3 h-3" /> : null}
                          </span>
                          <span className="text-[14px] font-medium text-[#1d1d1f] truncate">
                            {opt.name}
                          </span>
                        </div>

                        <span className="text-[13px] font-medium text-[#6e6e73] tabular-nums shrink-0">
                          {opt.priceDelta > 0 ? `+${formatPKR(opt.priceDelta)}` : "Included"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Kitchen Instructions */}
          <div className="pt-4 border-t border-black/[0.05]">
            <label className="block text-[14px] font-semibold text-[#1d1d1f] mb-2">
              Special Kitchen Instructions{" "}
              <span className="font-normal text-[#6e6e73]">(Optional)</span>
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={2}
              maxLength={200}
              placeholder="e.g. Less spicy, extra crispy, cut into 8 slices, no onions..."
              className="w-full rounded-2xl border border-black/[0.09] bg-[#fbfbfd] px-4 py-3 text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#111113] focus:bg-white transition-colors resize-none"
            />
          </div>
        </div>

        {/* Sticky Glass Action Footer */}
        <div className="px-6 py-4 bg-white/95 backdrop-blur-xl border-t border-black/[0.06] flex items-center gap-3 shrink-0">
          {/* Quantity stepper */}
          <div className="inline-flex items-center rounded-full bg-[#f5f5f7] p-1 border border-black/[0.05]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-9 h-9 rounded-full hover:bg-white flex items-center justify-center text-[#1d1d1f] transition-colors cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-[15px] font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="w-9 h-9 rounded-full hover:bg-white flex items-center justify-center text-[#1d1d1f] transition-colors cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Add to Bag Button */}
          <button
            type="button"
            disabled={Boolean(missingRequiredGroup)}
            onClick={handleAddToCart}
            className="flex-1 py-3.5 px-6 rounded-full bg-[#111113] hover:bg-[#d71920] disabled:bg-black/25 text-white text-[15px] font-semibold flex items-center justify-between gap-2 transition-colors shadow-sm cursor-pointer"
          >
            <span>
              {missingRequiredGroup ? `Select ${missingRequiredGroup.name}` : "Add to Bag"}
            </span>
            <span className="tabular-nums">{formatPKR(lineTotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
