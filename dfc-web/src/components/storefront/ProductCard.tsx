"use client";

import React from "react";
import { Flame, Plus } from "lucide-react";
import { formatPKR, type ProductDTO } from "@/lib/types";

interface ProductCardProps {
  product: ProductDTO;
  onSelect: (product: ProductDTO) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const hasOptions = product.variants.length > 0 || product.addonGroups.length > 0;
  const startingPrice =
    product.variants.length > 0
      ? Math.min(...product.variants.map((v) => v.price))
      : product.basePrice;

  return (
    <article
      onClick={() => onSelect(product)}
      className="apple-card group rounded-[24px] overflow-hidden flex flex-col cursor-pointer"
    >
      {/* Crisp Studio Food Container */}
      <div className="relative aspect-[4/3] bg-[#f5f5f7] overflow-hidden">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-500 ease-out"
        />

        {/* Minimal Frosted Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          {product.badge ? (
            <span className="px-2.5 py-1 rounded-full bg-white/88 backdrop-blur-md text-[11px] font-semibold tracking-[-0.01em] text-[#1d1d1f] shadow-xs">
              {product.badge}
            </span>
          ) : (
            <span />
          )}
          {product.isSpicy ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#d71920]/90 backdrop-blur-md text-[10px] font-semibold text-white">
              <Flame className="w-3 h-3" />
              Spicy
            </span>
          ) : null}
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-[#1d1d1f] leading-snug group-hover:text-[#d71920] transition-colors">
            {product.name}
          </h3>
          <p className="mt-1.5 text-[13px] text-[#6e6e73] leading-relaxed line-clamp-2">
            {product.description}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-black/[0.04] flex items-center justify-between gap-3">
          <div className="tabular-nums">
            {product.variants.length > 0 ? (
              <span className="block text-[10px] uppercase tracking-wider font-medium text-[#6e6e73]">
                From
              </span>
            ) : null}
            <div className="flex items-baseline gap-2">
              <span className="text-[16px] font-semibold text-[#1d1d1f]">
                {formatPKR(startingPrice)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > startingPrice ? (
                <span className="text-[12px] text-[#86868b] line-through">
                  {formatPKR(product.compareAtPrice)}
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(product);
            }}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#f5f5f7] group-hover:bg-[#111113] text-[#1d1d1f] group-hover:text-white text-[13px] font-semibold transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{hasOptions ? "Select" : "Add"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
