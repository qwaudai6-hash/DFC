"use client";

import React, { useState } from "react";
import {
  Bike,
  Building2,
  CheckCircle2,
  ChefHat,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  RefreshCw,
  Search,
  Smartphone,
  Star,
  X,
} from "lucide-react";
import { buildGoogleMapsPinUrl } from "@/lib/geo";
import {
  formatPKR,
  ORDER_STATUS_META,
  type OrderDTO,
  type OrderStatus,
  type RiderDTO,
} from "@/lib/types";

interface OrdersTabProps {
  orders: OrderDTO[];
  riders: RiderDTO[];
  onRefresh: () => Promise<void>;
  onUpdateOrder: (
    id: string,
    payload: {
      status?: OrderStatus;
      paymentStatus?: "PAID" | "UNPAID";
      riderId?: string | null;
      riderName?: string;
      riderPhone?: string;
    }
  ) => Promise<void>;
}

const NEXT_STATUS_ACTION: Partial<
  Record<OrderStatus, { next: OrderStatus; label: string; color: string }>
> = {
  PENDING: { next: "CONFIRMED", label: "Accept Order", color: "bg-blue-600 hover:bg-blue-700" },
  CONFIRMED: {
    next: "PREPARING",
    label: "Start Cooking",
    color: "bg-orange-500 hover:bg-orange-600",
  },
  PREPARING: {
    next: "OUT_FOR_DELIVERY",
    label: "Dispatch Rider",
    color: "bg-purple-600 hover:bg-purple-700",
  },
  OUT_FOR_DELIVERY: {
    next: "DELIVERED",
    label: "Mark Delivered",
    color: "bg-emerald-600 hover:bg-emerald-700",
  },
};

export function OrdersTab({ orders, riders, onRefresh, onUpdateOrder }: OrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedRiderByOrder, setSelectedRiderByOrder] = useState<Record<string, string>>({});
  const [receiptOrder, setReceiptOrder] = useState<OrderDTO | null>(null);

  const filtered = orders.filter((o) => {
    if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.branchName || "").toLowerCase().includes(q) ||
        (o.deliveryArea || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleAction = async (
    id: string,
    payload: Parameters<OrdersTabProps["onUpdateOrder"]>[1]
  ) => {
    setUpdatingId(id);
    try {
      await onUpdateOrder(id, payload);
    } finally {
      setUpdatingId(null);
    }
  };

  const buildRiderWhatsAppUrl = (order: OrderDTO) => {
    const cleanPhone = (order.riderPhone || "").replace(/[^0-9]/g, "");
    const intl = cleanPhone.startsWith("0") ? `92${cleanPhone.slice(1)}` : cleanPhone;
    const mapLink =
      order.customerLat && order.customerLng
        ? buildGoogleMapsPinUrl(order.customerLat, order.customerLng)
        : "";
    const msg = encodeURIComponent(
      `🛵 *NEW DFC DELIVERY DISPATCH*\nOrder: *${order.orderNumber}* (${order.branchCode || "DFC"})\nCustomer: ${order.customerName}\nPhone: ${order.customerPhone}\nArea: ${order.deliveryArea || ""}\nAddress: ${order.deliveryAddress || ""}${
        order.landmark ? ` (${order.landmark})` : ""
      }\n${mapLink ? `📍 GPS Pin: ${mapLink}\n` : ""}Collect: *${
        order.paymentStatus === "PAID" ? "PAID ONLINE (Rs. 0)" : formatPKR(order.total)
      }*\nItems: ${order.items.map((i) => `${i.quantity}x ${i.productName}`).join(", ")}`
    );
    return `https://wa.me/${intl}?text=${msg}`;
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[
            "ALL",
            "PENDING",
            "CONFIRMED",
            "PREPARING",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "CANCELLED",
          ].map((st) => {
            const count =
              st === "ALL" ? orders.length : orders.filter((o) => o.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#111113] text-white"
                    : "bg-white border border-black/[0.07] text-[#6e6e73] hover:text-[#1d1d1f]"
                }`}
              >
                {st === "ALL" ? "All" : ORDER_STATUS_META[st as OrderStatus].shortLabel}{" "}
                <span className="opacity-70 tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-[260px]">
            <Search className="w-4 h-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, branch, phone..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-white border border-black/[0.08] text-[13px] focus:outline-none focus:border-[#111113]"
            />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="p-2.5 rounded-full bg-white border border-black/[0.08] hover:bg-[#f5f5f7] cursor-pointer"
            title="Refresh orders"
          >
            <RefreshCw className="w-4 h-4 text-[#1d1d1f]" />
          </button>
        </div>
      </div>

      {/* Orders Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[26px] bg-white border border-black/[0.06] p-12 text-center text-[14px] text-[#6e6e73]">
          No orders matching this filter right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const nextAction =
              order.orderType === "PICKUP" && order.status === "PREPARING"
                ? {
                    next: "DELIVERED" as OrderStatus,
                    label: "Ready & Collected",
                    color: "bg-emerald-600 hover:bg-emerald-700",
                  }
                : NEXT_STATUS_ACTION[order.status];

            // Only riders belonging to THIS order's branch can be assigned!
            const branchRiders = riders.filter(
              (r) => r.branchId === order.branchId && r.isActive
            );
            const chosenRiderId =
              selectedRiderByOrder[order.id] ?? order.riderId ?? "";

            return (
              <div
                key={order.id}
                className="rounded-[24px] bg-white border border-black/[0.06] p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3.5 border-b border-black/[0.05]">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                          {order.orderNumber}
                        </span>
                        {order.branchCode ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#111113] text-white text-[10px] font-bold">
                            <Building2 className="w-2.5 h-2.5" />
                            {order.branchCode} · {order.branchCity}
                          </span>
                        ) : null}
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${meta.bg} ${meta.color}`}
                        >
                          {meta.shortLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[10px] font-semibold text-[#1d1d1f]">
                          {order.source === "FLUTTER_APP" ? (
                            <>
                              <Smartphone className="w-3 h-3 text-[#d71920]" /> App
                            </>
                          ) : (
                            <>
                              <Globe className="w-3 h-3 text-blue-600" /> Web
                            </>
                          )}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#86868b] mt-1 inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(order.createdAt).toLocaleString("en-PK", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <span>· {order.orderType}</span>
                        {order.rating ? (
                          <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                            · {order.rating} <Star className="w-3 h-3 fill-amber-400" />
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="text-right tabular-nums">
                      <div className="text-[18px] font-semibold text-[#1d1d1f]">
                        {formatPKR(order.total)}
                      </div>
                      <div className="text-[11px] text-[#6e6e73]">
                        {order.collectedPaymentMethod
                          ? `Collected: ${order.collectedPaymentMethod}`
                          : order.paymentMethod}{" "}
                        ·{" "}
                        <span
                          className={
                            order.paymentStatus === "PAID"
                              ? "text-emerald-700 font-semibold"
                              : "text-amber-700 font-semibold"
                          }
                        >
                          {order.paymentStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Customer & GPS Address */}
                  <div className="py-3 border-b border-black/[0.05] text-[13px] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1d1d1f]">{order.customerName}</span>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1 text-[#d71920] font-semibold tabular-nums hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {order.customerPhone}
                      </a>
                    </div>
                    {order.orderType === "DELIVERY" ? (
                      <div className="text-[#6e6e73] flex items-start justify-between gap-2">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#86868b] shrink-0 mt-0.5" />
                          <span>
                            {order.deliveryAddress}
                            {order.landmark ? ` (${order.landmark})` : ""} ·{" "}
                            <strong className="text-[#1d1d1f]">{order.deliveryArea}</strong>
                            {order.distanceKm !== null ? ` (${order.distanceKm} km)` : ""}
                          </span>
                        </div>
                        {order.customerLat && order.customerLng ? (
                          <a
                            href={buildGoogleMapsPinUrl(order.customerLat, order.customerLng)}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold hover:bg-blue-100"
                          >
                            Maps Pin <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : null}
                      </div>
                    ) : (
                      <div className="text-[#6e6e73]">
                        Self Pickup at {order.branchName || "Branch Counter"}
                      </div>
                    )}
                    {order.notes ? (
                      <div className="text-[12px] bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl mt-1.5">
                        Note: {order.notes}
                      </div>
                    ) : null}
                  </div>

                  {/* Kitchen Items */}
                  <div className="py-3 space-y-2">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-2 text-[13px]">
                        <div className="min-w-0">
                          <span className="font-semibold text-[#1d1d1f]">
                            {item.quantity}× {item.productName}
                          </span>
                          {item.variantName ? (
                            <span className="text-[#6e6e73]"> · {item.variantName}</span>
                          ) : null}
                          {item.selectedAddons.length > 0 ? (
                            <div className="text-[11px] text-[#6e6e73]">
                              {item.selectedAddons.map((a) => a.optionName).join(", ")}
                            </div>
                          ) : null}
                          {item.instructions ? (
                            <div className="text-[11px] font-medium text-[#d71920]">
                              Kitchen: “{item.instructions}”
                            </div>
                          ) : null}
                        </div>
                        <span className="font-medium text-[#1d1d1f] tabular-nums shrink-0">
                          {formatPKR(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Branch Rider Assignment Panel */}
                  {order.orderType === "DELIVERY" &&
                  order.status !== "DELIVERED" &&
                  order.status !== "CANCELLED" ? (
                    <div className="pt-2.5 border-t border-black/[0.05] space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#6e6e73]">
                        <span>Assign {order.branchCity || "Branch"} Rider</span>
                        {order.riderName ? (
                          <span className="text-purple-700">Assigned: {order.riderName}</span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={chosenRiderId}
                          onChange={(e) =>
                            setSelectedRiderByOrder((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[160px] rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3 py-2 text-[12px] font-medium"
                        >
                          <option value="">-- Select Branch Rider --</option>
                          {branchRiders.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} ({r.status === "AVAILABLE" ? "Available" : r.status}) ·{" "}
                              {r.vehicleNumber || r.phone}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={!chosenRiderId || updatingId === order.id}
                          onClick={() =>
                            handleAction(order.id, {
                              riderId: chosenRiderId,
                              status:
                                order.status === "PREPARING" || order.status === "CONFIRMED"
                                  ? "OUT_FOR_DELIVERY"
                                  : order.status,
                            })
                          }
                          className="px-3.5 py-2 rounded-xl bg-[#111113] hover:bg-purple-700 disabled:opacity-40 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Bike className="w-3.5 h-3.5" />
                          {order.riderId === chosenRiderId ? "Update" : "Assign & Dispatch"}
                        </button>

                        {order.riderPhone ? (
                          <a
                            href={buildRiderWhatsAppUrl(order)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold inline-flex items-center gap-1"
                            title="Send Order + GPS Pin to Rider on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Rider
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Action Bar */}
                <div className="pt-3 border-t border-black/[0.05] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReceiptOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] font-semibold text-[#1d1d1f] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Bill
                    </button>
                    {order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" ? (
                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleAction(order.id, { paymentStatus: "PAID" })}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[12px] font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                      </button>
                    ) : null}
                    {order.status !== "DELIVERED" && order.status !== "CANCELLED" ? (
                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleAction(order.id, { status: "CANCELLED" })}
                        className="px-3 py-2 rounded-full text-rose-600 hover:bg-rose-50 text-[12px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>

                  {nextAction ? (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() =>
                        handleAction(order.id, {
                          status: nextAction.next,
                          ...(chosenRiderId && nextAction.next === "OUT_FOR_DELIVERY"
                            ? { riderId: chosenRiderId }
                            : {}),
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${nextAction.color}`}
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                      {updatingId === order.id ? "Updating..." : nextAction.label}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Printable Thermal Receipt Modal */}
      {receiptOrder ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-[360px] bg-white rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="receipt-print p-6 font-mono text-[12px] text-[#1d1d1f] space-y-3">
              <div className="text-center border-b border-dashed border-black/25 pb-3">
                <div className="text-[16px] font-bold">
                  {receiptOrder.branchName || "DFC DEPALPUR"}
                </div>
                <div>
                  {receiptOrder.branchCode || "BR-01"} · {receiptOrder.branchCity || "Depalpur"}
                </div>
              </div>
              <div className="flex justify-between">
                <span>Order: {receiptOrder.orderNumber}</span>
                <span>{receiptOrder.orderType}</span>
              </div>
              <div>
                Customer: {receiptOrder.customerName} ({receiptOrder.customerPhone})
                {receiptOrder.deliveryAddress ? (
                  <div>Addr: {receiptOrder.deliveryAddress}</div>
                ) : null}
                {receiptOrder.riderName ? (
                  <div>
                    Rider: {receiptOrder.riderName} ({receiptOrder.riderPhone})
                  </div>
                ) : null}
              </div>
              <div className="border-y border-dashed border-black/25 py-2.5 space-y-1.5">
                {receiptOrder.items.map((item) => (
                  <div key={item.id}>
                    <div className="flex justify-between font-semibold">
                      <span>
                        {item.quantity}x {item.productName}
                      </span>
                      <span>{formatPKR(item.lineTotal)}</span>
                    </div>
                    {item.variantName ? <div className="pl-3">Size: {item.variantName}</div> : null}
                    {item.selectedAddons.map((a, idx) => (
                      <div key={idx} className="pl-3">
                        + {a.optionName}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatPKR(receiptOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span>{formatPKR(receiptOrder.deliveryFee)}</span>
                </div>
                {receiptOrder.discount > 0 ? (
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>-{formatPKR(receiptOrder.discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[15px] font-bold pt-1 border-t border-black/20">
                  <span>TOTAL</span>
                  <span>{formatPKR(receiptOrder.total)}</span>
                </div>
              </div>
            </div>
            <div className="no-print px-6 py-4 bg-[#f5f5f7] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="px-4 py-2 rounded-full bg-white text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 rounded-full bg-[#111113] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Kitchen Bill
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
