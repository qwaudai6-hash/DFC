"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ReceiptText, Search } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPKR, ORDER_STATUS_META, type OrderDTO } from "@/lib/types";

export default function CustomerOrdersPage() {
  const { recentOrderNumbers } = useCart();
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/v1/orders?phone=${encodeURIComponent(phone.trim())}`);
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fbfbfd] px-4 sm:px-6 py-10">
      <div className="max-w-[760px] mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to DFC Menu
        </Link>

        <div className="rounded-[30px] bg-white border border-black/[0.06] p-6 sm:p-9 shadow-sm">
          <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
            Your Orders
          </h1>
          <p className="text-[14px] text-[#6e6e73] mt-1">
            Look up all past and active DFC Depalpur orders using your mobile number.
          </p>

          <form onSubmit={handleLookup} className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#86868b] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter mobile number (e.g. 0300-4412890)"
                className="w-full pl-11 pr-4 py-3 rounded-full border border-black/[0.1] bg-[#fbfbfd] text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              {loading ? "Searching..." : "Find Orders"}
            </button>
          </form>

          {recentOrderNumbers.length > 0 ? (
            <div className="mt-6 pt-5 border-t border-black/[0.06]">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#86868b] mb-2.5">
                Quick Access from This Device
              </div>
              <div className="flex flex-wrap gap-2">
                {recentOrderNumbers.map((num) => (
                  <Link
                    key={num}
                    href={`/track/${num}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#111113] hover:text-white text-[13px] font-semibold transition-colors"
                  >
                    <ReceiptText className="w-3.5 h-3.5" />
                    {num}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {searched ? (
          orders.length === 0 ? (
            <div className="rounded-[24px] bg-white border border-black/[0.06] p-10 text-center text-[14px] text-[#6e6e73]">
              No orders found for <strong className="text-[#1d1d1f]">{phone}</strong>.
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <Link
                    key={order.id}
                    href={`/track/${order.orderNumber}`}
                    className="apple-card block rounded-[24px] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[16px] font-semibold text-[#1d1d1f]">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${meta.bg} ${meta.color}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#6e6e73] mt-1">
                          {order.items.map((i) => `${i.quantity}× ${i.productName}`).join(", ")}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[16px] font-semibold text-[#1d1d1f] tabular-nums">
                          {formatPKR(order.total)}
                        </div>
                        <div className="text-[12px] text-[#d71920] font-semibold inline-flex items-center gap-1 mt-0.5">
                          Track Live <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
