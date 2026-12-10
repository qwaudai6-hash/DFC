"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Clock,
  Flame,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { buildGoogleMapsPinUrl, buildOsmEmbedUrl } from "@/lib/geo";
import {
  formatPKR,
  type BannerDTO,
  type BranchDTO,
  type CategoryDTO,
  type ProductDTO,
  type StoreSettingsDTO,
} from "@/lib/types";
import { Navbar } from "./Navbar";
import { AreaModal } from "./AreaModal";
import { HeroCarousel } from "./HeroCarousel";
import { ProductCard } from "./ProductCard";
import { ProductCustomizeModal } from "./ProductCustomizeModal";
import { CartDrawer } from "./CartDrawer";
import { CheckoutModal } from "./CheckoutModal";

interface StorefrontClientProps {
  store: StoreSettingsDTO;
  branches: BranchDTO[];
  banners: BannerDTO[];
  initialCategories: CategoryDTO[];
}

export function StorefrontClient({
  store,
  branches,
  banners,
  initialCategories,
}: StorefrontClientProps) {
  const { selectedBranch, setSelectedBranch, itemCount, total, setIsCartOpen } = useCart();

  const [categories, setCategories] = useState<CategoryDTO[]>(initialCategories);
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductDTO | null>(null);
  const [isAreaModalOpen, setIsAreaModalOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Sync URL ?branch=BR-02 deep-link OR default branch on first visit
  useEffect(() => {
    if (branches.length === 0) return;
    if (typeof window !== "undefined") {
      const param = new URLSearchParams(window.location.search).get("branch");
      if (param) {
        const matched = branches.find(
          (b) =>
            b.code.toLowerCase() === param.toLowerCase() ||
            b.slug.toLowerCase() === param.toLowerCase() ||
            b.id === param
        );
        if (matched && matched.id !== selectedBranch?.id) {
          setSelectedBranch(matched);
          return;
        }
      }
    }
    if (!selectedBranch || !branches.some((b) => b.id === selectedBranch.id)) {
      setSelectedBranch(branches[0]);
    }
  }, [branches, selectedBranch, setSelectedBranch]);

  // Reload per-branch menu availability whenever branch changes
  useEffect(() => {
    if (!selectedBranch?.id) return;
    let active = true;
    fetch(`/api/v1/menu?branchId=${encodeURIComponent(selectedBranch.id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedBranch?.id]);

  const activeBranch =
    branches.find((b) => b.id === selectedBranch?.id) || branches[0] || null;

  const allProducts = useMemo(() => categories.flatMap((c) => c.products), [categories]);

  const popularProducts = useMemo(
    () => allProducts.filter((p) => p.isPopular).slice(0, 6),
    [allProducts]
  );

  const upsellProducts = useMemo(() => {
    const sides = categories.find((c) => c.slug === "sides-beverages")?.products || [];
    return sides.length > 0 ? sides : allProducts.slice(-4);
  }, [categories, allProducts]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter((c) => activeCategorySlug === "all" || c.slug === activeCategorySlug)
      .map((cat) => ({
        ...cat,
        products: q
          ? cat.products.filter(
              (p) =>
                p.name.toLowerCase().includes(q) ||
                p.description.toLowerCase().includes(q) ||
                (p.badge && p.badge.toLowerCase().includes(q)) ||
                cat.name.toLowerCase().includes(q)
            )
          : cat.products,
      }))
      .filter((cat) => cat.products.length > 0);
  }, [categories, activeCategorySlug, searchQuery]);

  const handleSelectCategory = (slug: string) => {
    setActiveCategorySlug(slug);
    const el = document.getElementById("menu-browser");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfbfd]">
      <Navbar store={store} onOpenAreaModal={() => setIsAreaModalOpen(true)} />

      <main className="flex-1 pb-24">
        {/* Hero Keynote Carousel */}
        <HeroCarousel
          banners={banners}
          store={{
            ...store,
            phonePrimary: activeBranch?.phonePrimary || store.phonePrimary,
          }}
          onSelectCategory={handleSelectCategory}
        />

        {/* Active Branch Strip (Nationwide Multi-Branch Quick Switcher) */}
        {activeBranch ? (
          <section className="max-w-[1240px] mx-auto px-4 sm:px-6 mt-5">
            <div className="rounded-[24px] bg-white border border-black/[0.06] px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#f5f5f7] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-[#d71920]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                      DFC · {activeBranch.city}
                    </span>
                    <span className="text-[12px] text-emerald-700 font-semibold">
                      {activeBranch.isOpen ? "● Open" : "● Closed"}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#6e6e73] truncate mt-0.5">
                    {activeBranch.address} · Est. {activeBranch.deliveryTimeMins} mins delivery
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAreaModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Switch Branch / GPS
                </button>
              </div>
            </div>
          </section>
        ) : null}

        {/* Quick Promo Chips Row */}
        <section className="max-w-[1240px] mx-auto px-4 sm:px-6 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { code: "WELCOME100", title: "Rs. 100 Off", desc: "On orders above Rs. 500" },
              { code: "DFC10", title: "10% Instant Discount", desc: "Up to Rs. 350 off your bag" },
              { code: "FAMILY250", title: "Rs. 250 Family Saving", desc: "On orders above Rs. 1,800" },
            ].map((promo) => (
              <div
                key={promo.code}
                className="rounded-2xl bg-white border border-black/[0.06] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#1d1d1f] truncate">
                    {promo.title}
                  </div>
                  <div className="text-[12px] text-[#6e6e73] truncate">{promo.desc}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#f5f5f7] border border-black/[0.06] text-[11px] font-mono font-semibold text-[#d71920] shrink-0">
                  {promo.code}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Sticky Frosted Category Bar + Spotlight Search */}
        <div
          id="menu-browser"
          className="sticky top-[98px] sm:top-[96px] z-30 mt-8 apple-glass border-y border-black/[0.06]"
        >
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center gap-3 justify-between">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setActiveCategorySlug("all")}
                className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                  activeCategorySlug === "all"
                    ? "bg-[#111113] text-white shadow-xs"
                    : "bg-[#f5f5f7] text-[#1d1d1f]/80 hover:bg-[#ebebef]"
                }`}
              >
                All Menu
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategorySlug(cat.slug)}
                  className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                    activeCategorySlug === cat.slug
                      ? "bg-[#111113] text-white shadow-xs"
                      : "bg-[#f5f5f7] text-[#1d1d1f]/80 hover:bg-[#ebebef]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative md:w-[270px] shrink-0">
              <Search className="w-4 h-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pizza, zinger, deals..."
                className="w-full pl-10 pr-9 py-2 rounded-full bg-[#f5f5f7] focus:bg-white border border-transparent focus:border-black/15 text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none transition-all"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#86868b] hover:text-[#1d1d1f] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Popular Picks Strip */}
        {activeCategorySlug === "all" && !searchQuery && popularProducts.length > 0 ? (
          <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-10">
            <div className="flex items-end justify-between mb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#d71920]">
                  <Flame className="w-3.5 h-3.5" /> {activeBranch?.city || "DFC"} Favorites
                </div>
                <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f] mt-1">
                  Most Ordered Right Now
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCategorySlug("hot-deals")}
                className="text-[13px] font-semibold text-[#d71920] hover:underline cursor-pointer"
              >
                All Deals →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {popularProducts.map((product) => (
                <ProductCard
                  key={`pop-${product.id}`}
                  product={product}
                  onSelect={setSelectedProduct}
                />
              ))}
            </div>
          </section>
        ) : null}

        {/* Full Categorized Menu Grid */}
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-12 space-y-14">
          {filteredCategories.length === 0 ? (
            <div className="rounded-[28px] bg-white border border-black/[0.06] py-16 text-center px-6">
              <Sparkles className="w-8 h-8 text-[#86868b] mx-auto mb-3" />
              <h3 className="text-[18px] font-semibold text-[#1d1d1f]">
                No items matched “{searchQuery}”
              </h3>
              <p className="text-[14px] text-[#6e6e73] mt-1">
                Try searching for Tikka, Crown Crust, Zinger, Wings, or Pasta.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategorySlug("all");
                }}
                className="mt-5 px-5 py-2.5 rounded-full bg-[#111113] text-white text-[13px] font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredCategories.map((cat) => (
              <section key={cat.id} id={`cat-${cat.slug}`}>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
                  <div>
                    <h2 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                      {cat.name}
                    </h2>
                    {cat.description ? (
                      <p className="text-[14px] text-[#6e6e73] mt-1">{cat.description}</p>
                    ) : null}
                  </div>
                  <span className="text-[12px] font-medium text-[#86868b] tabular-nums">
                    {cat.products.length} {cat.products.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {cat.products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setSelectedProduct}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Clean Location Pin & Footer Showcase — Unified "DFC" Brand (No Hardcoded Branch Title) */}
        {activeBranch ? (
          <section className="max-w-[1240px] mx-auto px-4 sm:px-6 mt-20">
            <div className="rounded-[32px] bg-[#111113] text-white p-7 sm:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden">
              <div className="lg:col-span-5 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[12px] font-medium text-white/90">
                  <MapPin className="w-3.5 h-3.5 text-[#d71920]" />
                  Location · Pinned Live
                </span>
                <h2 className="text-[30px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.06]">
                  DFC
                </h2>
                <p className="text-[14px] text-white/65 leading-relaxed">
                  Delhi Fried Chicken · Artisan Pizza, Crispy Zingers &amp; Family Deals crafted
                  fresh to order and delivered hot to your pinned doorstep.
                </p>
                <div className="space-y-2.5 text-[13px] text-white/80 pt-1">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#d71920] shrink-0 mt-0.5" />
                    <span>
                      {activeBranch.address}
                      {activeBranch.plusCode ? ` (${activeBranch.plusCode})` : ""}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-[#d71920] shrink-0 mt-0.5" />
                    <span className="tabular-nums">
                      {activeBranch.phonePrimary}
                      {activeBranch.phoneSecondary ? ` · ${activeBranch.phoneSecondary}` : ""}
                      {activeBranch.landline ? ` · ${activeBranch.landline}` : ""}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#d71920] shrink-0 mt-0.5" />
                    <span>
                      Open Daily · {activeBranch.openingTime} – {activeBranch.closingTime}
                    </span>
                  </div>
                </div>
                <div className="pt-2 flex flex-wrap gap-3">
                  <a
                    href={`https://wa.me/${activeBranch.whatsappNumber}?text=${encodeURIComponent(
                      "Assalam-o-Alaikum DFC! I would like to place an order."
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-[13px] font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Order
                  </a>
                  <a
                    href={buildGoogleMapsPinUrl(activeBranch.latitude, activeBranch.longitude)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/12 hover:bg-white/20 text-white text-[13px] font-semibold transition-colors"
                  >
                    <Navigation className="w-4 h-4" />
                    Open Location Pin
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-3xl overflow-hidden border border-white/15 bg-white/5 relative">
                  <iframe
                    title="DFC Location Pin"
                    src={buildOsmEmbedUrl(activeBranch.latitude, activeBranch.longitude, 0.01)}
                    className="w-full h-[270px] border-0"
                    loading="lazy"
                  />
                  <div className="px-4 py-2.5 bg-black/70 backdrop-blur-md flex items-center justify-between text-[12px] text-white/85">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-[#d71920]" />
                      DFC — {activeBranch.city}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAreaModalOpen(true)}
                      className="text-white/80 hover:text-white underline cursor-pointer text-[11px]"
                    >
                      Change Location
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      {/* Clean Apple Footer — Unified "DFC" Brand */}
      <footer className="border-t border-black/[0.06] bg-white py-10 px-4 sm:px-6">
        <div className="max-w-[1240px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-[13px] text-[#6e6e73]">
          <div>
            <div className="font-semibold text-[#1d1d1f] text-[16px] tracking-[-0.02em]">
              DFC
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#d71920] shrink-0" />
              <span>{activeBranch?.address || store.address}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link href="/track" className="hover:text-[#1d1d1f]">
              Track Order
            </Link>
            <Link href="/orders" className="hover:text-[#1d1d1f]">
              My Orders
            </Link>
            <Link href="/admin" className="hover:text-[#1d1d1f]">
              Admin Portal
            </Link>
            <Link href="/privacy" className="hover:text-[#1d1d1f]">
              Privacy Policy
            </Link>
            <a
              href={`tel:${activeBranch?.phonePrimary || store.phonePrimary}`}
              className="text-[#1d1d1f] font-semibold"
            >
              {activeBranch?.phonePrimary || store.phonePrimary}
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bag Pill */}
      {itemCount > 0 ? (
        <div className="fixed bottom-5 left-4 right-4 z-40 sm:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full py-3.5 px-5 rounded-full bg-[#111113] text-white shadow-2xl flex items-center justify-between font-semibold text-[14px]"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              View Bag ({itemCount})
            </span>
            <span className="tabular-nums">{formatPKR(total)}</span>
          </button>
        </div>
      ) : null}

      <AreaModal
        open={isAreaModalOpen}
        onClose={() => setIsAreaModalOpen(false)}
        branches={branches}
      />

      <ProductCustomizeModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />

      <CartDrawer
        upsellProducts={upsellProducts}
        onCheckout={() => setIsCheckoutOpen(true)}
        onQuickAddProduct={(p) => {
          setIsCartOpen(false);
          setSelectedProduct(p);
        }}
      />

      <CheckoutModal
        open={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        branches={branches}
        store={store}
      />
    </div>
  );
}
