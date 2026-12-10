"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bike,
  Building2,
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShoppingBag,
  Star,
  XCircle,
} from "lucide-react";
import { buildGoogleMapsPinUrl, buildOsmEmbedUrl } from "@/lib/geo";
import { formatPKR, ORDER_STATUS_META, type OrderDTO, type OrderStatus } from "@/lib/types";

interface TrackBranchInfo {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  phonePrimary: string;
  whatsappNumber: string;
}

const STEPS: Array<{
  status: OrderStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { status: "PENDING", label: "Order Placed", icon: ShoppingBag },
  { status: "CONFIRMED", label: "Confirmed", icon: Check },
  { status: "PREPARING", label: "Preparing", icon: ChefHat },
  { status: "OUT_FOR_DELIVERY", label: "On the Way", icon: Bike },
  { status: "DELIVERED", label: "Delivered", icon: Check },
];

export default function LiveOrderTrackPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = decodeURIComponent(params.orderNumber || "").toUpperCase();

  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [branch, setBranch] = useState<TrackBranchInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Rating state
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderNumber)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found");
        setOrder(null);
      } else {
        setOrder(data.order);
        setBranch(data.branch || null);
        setError(null);
      }
    } catch {
      setError("Unable to load order status.");
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 8000);
    return () => clearInterval(interval);
  }, [fetchOrder]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderNumber)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: stars, comment }),
      });
      if (res.ok) {
        await fetchOrder();
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fbfbfd] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <RefreshCw className="w-7 h-7 text-[#1d1d1f] animate-spin mx-auto" />
          <p className="text-[14px] text-[#6e6e73]">Fetching live branch status for {orderNumber}...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#fbfbfd] px-4 py-16">
        <div className="max-w-[460px] mx-auto rounded-[28px] bg-white border border-black/[0.06] p-8 text-center">
          <XCircle className="w-10 h-10 text-[#d71920] mx-auto mb-3" />
          <h1 className="text-[20px] font-semibold text-[#1d1d1f]">Order Not Found</h1>
          <p className="text-[14px] text-[#6e6e73] mt-1.5">{error}</p>
          <Link
            href="/track"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111113] text-white text-[13px] font-semibold"
          >
            Try Another Order Number
          </Link>
        </div>
      </div>
    );
  }

  const activeSteps =
    order.orderType === "PICKUP"
      ? STEPS.filter((s) => s.status !== "OUT_FOR_DELIVERY")
      : STEPS;

  const currentStepIdx = activeSteps.findIndex((s) => s.status === order.status);
  const statusMeta = ORDER_STATUS_META[order.status];
  const branchPhone = branch?.phonePrimary || "0310-3377882";
  const whatsappNumber = branch?.whatsappNumber || "923103377882";

  const mapLat = order.customerLat ?? branch?.latitude ?? 30.6736831;
  const mapLng = order.customerLng ?? branch?.longitude ?? 73.6487707;

  const whatsappSummary = encodeURIComponent(
    `Assalam-o-Alaikum ${branch?.name || "DFC"}!\nOrder #${order.orderNumber}\nName: ${order.customerName}\nPhone: ${order.customerPhone}\nType: ${order.orderType}\nTotal: ${formatPKR(order.total)}\n${
      order.customerLat && order.customerLng
        ? `Location Pin: ${buildGoogleMapsPinUrl(order.customerLat, order.customerLng)}\n`
        : ""
    }Items:\n${order.items
      .map((i) => `- ${i.quantity}x ${i.productName}${i.variantName ? ` (${i.variantName})` : ""}`)
      .join("\n")}`
  );

  return (
    <div className="min-h-screen bg-[#fbfbfd] px-4 sm:px-6 py-8 sm:py-12">
      <div className="max-w-[860px] mx-auto space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
          >
            <ArrowLeft className="w-4 h-4" /> Back to DFC Menu
          </Link>
          <button
            type="button"
            onClick={fetchOrder}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.08] text-[12px] font-medium text-[#1d1d1f] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Live Sync
          </button>
        </div>

        {/* Status Hero Card */}
        <div className="rounded-[30px] bg-white border border-black/[0.06] shadow-sm p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[12px] font-semibold ${statusMeta.bg} ${statusMeta.color}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {statusMeta.label}
                </span>
                {branch ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5f5f7] text-[12px] font-semibold text-[#1d1d1f]">
                    <Building2 className="w-3.5 h-3.5 text-[#d71920]" />
                    {branch.code} · {branch.city}
                  </span>
                ) : null}
              </div>
              <h1 className="mt-3 text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                Order {order.orderNumber}
              </h1>
              <p className="text-[14px] text-[#6e6e73] mt-1">{statusMeta.description}</p>
            </div>

            <div className="rounded-2xl bg-[#f5f5f7] px-4 py-3 text-right tabular-nums">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                {order.distanceKm !== null ? `${order.distanceKm} km · Est.` : "Est. Time"}
              </div>
              <div className="text-[20px] font-semibold text-[#1d1d1f] inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#d71920]" />
                {order.status === "DELIVERED" ? "Completed" : `~${order.estimatedMins} mins`}
              </div>
            </div>
          </div>

          {/* Visual Stepper */}
          {order.status !== "CANCELLED" ? (
            <div className="mt-8 pt-6 border-t border-black/[0.06]">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {activeSteps.map((step, i) => {
                  const Icon = step.icon;
                  const done = currentStepIdx >= i;
                  const isCurrent = currentStepIdx === i;
                  return (
                    <div
                      key={step.status}
                      className={`rounded-2xl p-3.5 border transition-all ${
                        isCurrent
                          ? "border-[#111113] bg-[#111113] text-white shadow-md"
                          : done
                            ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                            : "border-black/[0.06] bg-[#fbfbfd] text-[#86868b]"
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center mb-2 ${
                          isCurrent
                            ? "bg-white text-[#111113]"
                            : done
                              ? "bg-emerald-600 text-white"
                              : "bg-black/[0.06] text-[#86868b]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[12px] font-semibold leading-snug">{step.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Rider Card */}
          {order.riderName ? (
            <div className="mt-6 rounded-2xl bg-[#f5f5f7] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#111113] text-white flex items-center justify-center">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[12px] text-[#6e6e73]">Assigned Branch Rider</div>
                  <div className="text-[15px] font-semibold text-[#1d1d1f]">{order.riderName}</div>
                </div>
              </div>
              {order.riderPhone ? (
                <a
                  href={`tel:${order.riderPhone}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-black/[0.08] text-[13px] font-semibold text-[#1d1d1f]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#d71920]" />
                  {order.riderPhone}
                </a>
              ) : null}
            </div>
          ) : null}

          {/* Live Map Card */}
          <div className="mt-6 rounded-2xl overflow-hidden border border-black/[0.07]">
            <iframe
              title="Delivery Location Map"
              src={buildOsmEmbedUrl(mapLat, mapLng, 0.009)}
              className="w-full h-[180px] border-0"
              loading="lazy"
            />
            <div className="px-4 py-2.5 bg-[#fbfbfd] flex items-center justify-between text-[12px] text-[#6e6e73]">
              <span className="truncate">
                {order.customerLat
                  ? `Delivery GPS Pin (${order.customerLat.toFixed(4)}, ${order.customerLng?.toFixed(4)})`
                  : `Branch: ${branch?.address || ""}`}
              </span>
              <a
                href={buildGoogleMapsPinUrl(mapLat, mapLng)}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#d71920] inline-flex items-center gap-1 shrink-0 ml-2"
              >
                Open Maps <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Contact Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappSummary}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              Send Receipt on WhatsApp
            </a>
            <a
              href={`tel:${branchPhone}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[#1d1d1f] text-[13px] font-semibold"
            >
              <Phone className="w-4 h-4 text-[#d71920]" />
              Call Branch ({branchPhone})
            </a>
          </div>
        </div>

        {/* Post-Delivery Star Rating Card */}
        {order.status === "DELIVERED" ? (
          <div className="rounded-[28px] bg-white border border-black/[0.06] p-6">
            {order.rating ? (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[15px] font-semibold text-[#1d1d1f]">
                    Thank you for rating {branch?.name || "DFC"}!
                  </div>
                  {order.ratingComment ? (
                    <p className="text-[13px] text-[#6e6e73] mt-1">“{order.ratingComment}”</p>
                  ) : null}
                </div>
                <div className="inline-flex items-center gap-1 text-amber-500 font-bold text-[16px]">
                  {order.rating} <Star className="w-4 h-4 fill-amber-400" />
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <div className="text-[16px] font-semibold text-[#1d1d1f]">
                  Rate your food & delivery experience
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStars(n)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          n <= stars ? "text-amber-400 fill-amber-400" : "text-black/15"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share a quick comment about food taste or rider speed..."
                    className="flex-1 rounded-full border border-black/[0.1] bg-[#fbfbfd] px-4 py-2.5 text-[13px]"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-5 py-2.5 rounded-full bg-[#111113] text-white text-[13px] font-semibold cursor-pointer"
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : null}

        {/* Items + Delivery Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 rounded-[28px] bg-white border border-black/[0.06] p-6">
            <h2 className="text-[16px] font-semibold text-[#1d1d1f] mb-4">Order Items</h2>
            <div className="space-y-3.5">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 pb-3.5 border-b border-black/[0.05] last:border-0 last:pb-0"
                >
                  <div className="flex gap-3 min-w-0">
                    {item.productImage ? (
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-12 h-12 rounded-xl object-cover bg-[#f5f5f7] shrink-0"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#1d1d1f]">
                        {item.quantity}× {item.productName}
                      </div>
                      {item.variantName ? (
                        <div className="text-[12px] text-[#6e6e73]">{item.variantName}</div>
                      ) : null}
                      {item.selectedAddons.length > 0 ? (
                        <div className="text-[11px] text-[#86868b] mt-0.5">
                          {item.selectedAddons.map((a) => a.optionName).join(" · ")}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <span className="text-[14px] font-semibold text-[#1d1d1f] tabular-nums shrink-0">
                    {formatPKR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-5 rounded-[28px] bg-white border border-black/[0.06] p-6 space-y-5">
            <div>
              <h2 className="text-[16px] font-semibold text-[#1d1d1f] mb-3">
                {order.orderType === "PICKUP" ? "Pickup Details" : "Delivery Details"}
              </h2>
              <div className="space-y-2 text-[13px] text-[#6e6e73]">
                <div className="font-semibold text-[#1d1d1f]">{order.customerName}</div>
                <div className="tabular-nums">{order.customerPhone}</div>
                {order.orderType === "DELIVERY" ? (
                  <div className="flex items-start gap-1.5 pt-1">
                    <MapPin className="w-4 h-4 text-[#d71920] shrink-0 mt-0.5" />
                    <span>
                      {order.deliveryAddress}
                      {order.landmark ? ` (${order.landmark})` : ""}
                      {order.deliveryArea ? ` — ${order.deliveryArea}` : ""}
                    </span>
                  </div>
                ) : (
                  <div>Counter Pickup · {branch?.address}</div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-black/[0.06] space-y-2 text-[13px] tabular-nums">
              <div className="flex justify-between text-[#6e6e73]">
                <span>Payment</span>
                <span className="font-semibold text-[#1d1d1f]">
                  {order.paymentMethod} ({order.paymentStatus})
                </span>
              </div>
              <div className="flex justify-between text-[#6e6e73]">
                <span>Subtotal</span>
                <span>{formatPKR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6e6e73]">
                <span>Delivery</span>
                <span>{order.deliveryFee === 0 ? "Free" : formatPKR(order.deliveryFee)}</span>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                  <span>-{formatPKR(order.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-2.5 border-t border-black/[0.06] text-[17px] font-semibold text-[#1d1d1f]">
                <span>Total</span>
                <span>{formatPKR(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
