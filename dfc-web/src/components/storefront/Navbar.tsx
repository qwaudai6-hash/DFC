"use client";

import React from "react";
import Link from "next/link";
import {
  ChevronDown,
  Clock,
  MapPin,
  PackageSearch,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPKR, type StoreSettingsDTO } from "@/lib/types";

interface NavbarProps {
  store: StoreSettingsDTO;
  onOpenAreaModal: () => void;
}

export function Navbar({ store, onOpenAreaModal }: NavbarProps) {
  const { orderType, setOrderType, selectedBranch, selectedArea, itemCount, total, setIsCartOpen } =
    useCart();

  const branchPhone = selectedBranch?.phonePrimary || store.phonePrimary;
  const branchOpen = selectedBranch ? selectedBranch.isOpen : store.isOpen;
  const openHours = selectedBranch
    ? `${selectedBranch.openingTime} – ${selectedBranch.closingTime}`
    : `${store.openingTime} – ${store.closingTime}`;

  return (
    <header className="sticky top-0 z-40">
      {/* Subtle Apple-style top announcement strip */}
      <div className="bg-[#111113] text-white/90 text-[12px] tracking-[-0.01em] py-2 px-4">
        <div className="max-w-[1240px] mx-auto flex items-center justify-between gap-4">
          <p className="truncate font-medium">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full mr-2 align-middle ${
                branchOpen ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />
            {branchOpen
              ? store.announcementText
              : `${selectedBranch?.name || store.name} is currently closed · Hours: ${openHours}`}
          </p>
          <div className="hidden md:flex items-center gap-4 text-white/70 shrink-0">
            <a href={`tel:${branchPhone}`} className="hover:text-white transition-colors">
              {selectedBranch?.code ? `${selectedBranch.code} · ` : ""}Call {branchPhone}
            </a>
            <span className="text-white/25">|</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {openHours}
            </span>
          </div>
        </div>
      </div>

      {/* Main frosted glass bar */}
      <nav className="apple-glass border-b border-black/[0.06]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-2xl bg-[#111113] flex items-center justify-center shadow-sm group-hover:bg-[#d71920] transition-colors">
                <span className="text-white font-bold text-[13px] tracking-[-0.04em]">DFC</span>
              </div>
              <div className="leading-tight">
                <div className="font-semibold text-[16px] tracking-[-0.025em] text-[#1d1d1f]">
                  DFC
                </div>
                <div className="text-[11px] text-[#6e6e73] hidden sm:block">
                  Delhi Fried Chicken{selectedBranch ? ` · ${selectedBranch.city}` : ""}
                </div>
              </div>
            </Link>

            {/* Apple segmented Delivery / Pickup switcher + Branch & Location pill */}
            <div className="hidden lg:flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-full bg-[#f5f5f7] border border-black/[0.05]">
                <button
                  type="button"
                  onClick={() => setOrderType("DELIVERY")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
                    orderType === "DELIVERY"
                      ? "bg-white text-[#1d1d1f] shadow-xs"
                      : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("PICKUP")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
                    orderType === "PICKUP"
                      ? "bg-white text-[#1d1d1f] shadow-xs"
                      : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  Pickup
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenAreaModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#ebebef] border border-black/[0.04] text-[12px] text-[#1d1d1f] transition-colors max-w-[270px] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#d71920] shrink-0" />
                <span className="truncate font-medium">
                  {orderType === "PICKUP"
                    ? `${selectedBranch?.city || "Depalpur"} (${selectedBranch?.code || "BR-01"}) Pickup`
                    : selectedArea
                      ? `${selectedBranch?.city || ""} · ${selectedArea.name}`
                      : `Select Branch / GPS`}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6e6e73] shrink-0" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/track"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium text-[#1d1d1f]/80 hover:text-[#1d1d1f] hover:bg-black/[0.04] transition-colors"
            >
              <PackageSearch className="w-4 h-4" />
              <span>Track</span>
            </Link>
            <Link
              href="/orders"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium text-[#1d1d1f]/80 hover:text-[#1d1d1f] hover:bg-black/[0.04] transition-colors"
            >
              <ReceiptText className="w-4 h-4" />
              <span>Orders</span>
            </Link>
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-black/[0.04] transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </Link>

            <button
              type="button"
              onClick={onOpenAreaModal}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-2 rounded-full bg-[#f5f5f7] text-[12px] font-medium text-[#1d1d1f] cursor-pointer"
              aria-label="Choose branch and delivery area"
            >
              <MapPin className="w-3.5 h-3.5 text-[#d71920]" />
              <span className="max-w-[90px] truncate">
                {selectedBranch?.city || "Branch"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 pl-3.5 pr-4 py-2 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-medium transition-colors shadow-sm cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">
                {itemCount > 0 ? `${itemCount} · ${formatPKR(total)}` : "Bag"}
              </span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
