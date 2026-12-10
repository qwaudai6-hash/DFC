"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, MapPin, Star } from "lucide-react";
import type { BannerDTO, StoreSettingsDTO } from "@/lib/types";

interface HeroCarouselProps {
  banners: BannerDTO[];
  store: StoreSettingsDTO;
  onSelectCategory: (slug: string) => void;
}

export function HeroCarousel({ banners, store, onSelectCategory }: HeroCarouselProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (banners.length === 0) return null;
  const active = banners[index] || banners[0];

  return (
    <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
      <div className="relative overflow-hidden rounded-[28px] sm:rounded-[34px] bg-[#111113] min-h-[380px] sm:min-h-[450px] flex items-end sm:items-center shadow-[0_24px_60px_-20px_rgba(0,0,0,0.28)]">
        {/* Background studio image */}
        <img
          key={active.id}
          src={active.imageUrl}
          fetchPriority="high"
          decoding="async"
          alt={active.title}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80 transition-opacity duration-500"
        />

        {/* Editorial gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-[#0d0d0f] via-[#0d0d0f]/75 to-[#0d0d0f]/15" />

        {/* Content */}
        <div className="relative z-10 w-full p-6 sm:p-12 lg:p-14 max-w-[650px]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-white/95 text-[12px] font-medium tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-[#d71920]" />
            {active.badge}
          </span>

          <h1 className="mt-4 text-[32px] sm:text-[48px] lg:text-[54px] font-semibold text-white leading-[1.05] tracking-[-0.035em]">
            {active.title}
          </h1>

          <p className="mt-3.5 text-[15px] sm:text-[17px] text-white/75 leading-relaxed max-w-[520px]">
            {active.subtitle}
          </p>

          <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectCategory(active.ctaCategorySlug || "hot-deals")}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#f5f5f7] text-[#111113] text-[14px] font-semibold transition-all shadow-lg cursor-pointer"
            >
              {active.ctaText}
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href={`tel:${store.phonePrimary}`}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/15 text-white text-[14px] font-medium transition-colors"
            >
              Call {store.phonePrimary}
            </a>
          </div>

          {/* Subtle Apple-style trust metrics */}
          <div className="mt-7 pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <strong className="text-white font-semibold">4.2</strong> (520+ Reviews)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-white/70" />
              25–35 min Delivery
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-white/70" />
              Delhi Mall, Pakpattan Chowk
            </span>
          </div>
        </div>

        {/* Carousel controls */}
        {banners.length > 1 ? (
          <>
            <div className="absolute bottom-5 right-6 z-10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + banners.length) % banners.length)}
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % banners.length)}
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex items-center gap-1.5 z-10">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === index ? "w-7 bg-white" : "w-1.5 bg-white/35 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
