"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, PackageSearch, ReceiptText } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function TrackSearchPage() {
  const router = useRouter();
  const { recentOrderNumbers } = useCart();
  const [orderInput, setOrderInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderInput.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-[#fbfbfd] px-4 sm:px-6 py-10">
      <div className="max-w-[560px] mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to DFC Menu
        </Link>

        <div className="rounded-[30px] bg-white border border-black/[0.06] shadow-sm p-7 sm:p-10">
          <div className="w-12 h-12 rounded-2xl bg-[#111113] text-white flex items-center justify-center mb-5">
            <PackageSearch className="w-6 h-6" />
          </div>

          <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
            Track Your Order
          </h1>
          <p className="text-[14px] text-[#6e6e73] mt-1.5 leading-relaxed">
            Enter your DFC Depalpur order number to watch real-time kitchen & rider progress.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value.toUpperCase())}
              placeholder="e.g. DFC-1002"
              className="flex-1 rounded-full border border-black/[0.1] bg-[#fbfbfd] px-5 py-3.5 text-[15px] font-medium uppercase tracking-wide focus:outline-none focus:border-[#111113] focus:bg-white"
            />
            <button
              type="submit"
              className="px-6 py-3.5 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              Track <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {recentOrderNumbers.length > 0 ? (
            <div className="mt-8 pt-6 border-t border-black/[0.06]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#86868b] mb-3">
                Recent Orders on This Device
              </div>
              <div className="flex flex-wrap gap-2">
                {recentOrderNumbers.map((num) => (
                  <Link
                    key={num}
                    href={`/track/${num}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#f5f5f7] hover:bg-[#111113] hover:text-white text-[13px] font-semibold text-[#1d1d1f] transition-colors"
                  >
                    <ReceiptText className="w-3.5 h-3.5" />
                    {num}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 pt-5 border-t border-black/[0.06]">
              <div className="text-[12px] text-[#86868b] mb-2">Try tracking a live sample order:</div>
              <div className="flex flex-wrap gap-2">
                {["DFC-1002", "DFC-1003", "DFC-1004"].map((num) => (
                  <Link
                    key={num}
                    href={`/track/${num}`}
                    className="px-3.5 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#111113] hover:text-white text-[12px] font-semibold transition-colors"
                  >
                    {num}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
