"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Building2,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  Navigation,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { buildOsmEmbedUrl } from "@/lib/geo";
import {
  formatPKR,
  type BranchDTO,
  type PaymentMethod,
  type StoreSettingsDTO,
} from "@/lib/types";

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  branches: BranchDTO[];
  store: StoreSettingsDTO;
}

export function CheckoutModal({ open, onClose, branches, store }: CheckoutModalProps) {
  const router = useRouter();
  const {
    items,
    orderType,
    setOrderType,
    selectedBranch,
    setSelectedBranch,
    selectedArea,
    setSelectedArea,
    userLocation,
    setUserLocation,
    coupon,
    subtotal,
    deliveryFee,
    discount,
    total,
    clearCart,
    addRecentOrderNumber,
  } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [paymentReference, setPaymentReference] = useState("");
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && userLocation?.address && !deliveryAddress) {
      setDeliveryAddress(userLocation.address);
    }
  }, [open, userLocation, deliveryAddress]);

  if (!open) return null;

  const activeBranch =
    branches.find((b) => b.id === selectedBranch?.id) || branches[0] || null;
  const branchAreas = activeBranch?.deliveryAreas || [];
  const activeArea =
    branchAreas.find((a) => a.id === selectedArea?.id) || branchAreas[0] || null;

  const handlePinGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Browser GPS geolocation is unavailable.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let addr = "";
        try {
          const [branchRes, nomRes] = await Promise.all([
            fetch(`/api/v1/branches?lat=${lat}&lng=${lng}`),
            fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`),
          ]);
          if (branchRes.ok) {
            const bData = await branchRes.json();
            if (bData.nearestBranch) {
              setSelectedBranch(bData.nearestBranch);
            }
          }
          if (nomRes.ok) {
            const nom = await nomRes.json();
            if (nom?.display_name) {
              addr = nom.display_name.split(",").slice(0, 3).join(", ");
              setDeliveryAddress(addr);
            }
          }
        } catch {
          // fallback to coordinates
        }
        setUserLocation({ lat, lng, address: addr || `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError("Could not capture GPS location. You can still enter your address manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (customerPhone.replace(/[^0-9]/g, "").length < 10) {
      setError("Please enter a valid 11-digit mobile number (e.g. 0310-3377882).");
      return;
    }
    if (orderType === "DELIVERY" && deliveryAddress.trim().length < 5) {
      setError("Please enter your street/house delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Client-Source": "WEB",
        },
        body: JSON.stringify({
          branchId: activeBranch?.id,
          orderType,
          paymentMethod,
          paymentReference: paymentMethod !== "COD" ? paymentReference.trim() : null,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          altPhone: altPhone.trim() || null,
          deliveryArea: orderType === "DELIVERY" ? activeArea?.name : null,
          deliveryAddress: orderType === "DELIVERY" ? deliveryAddress.trim() : null,
          landmark: orderType === "DELIVERY" ? landmark.trim() || null : null,
          customerLat: orderType === "DELIVERY" ? userLocation?.lat ?? null : null,
          customerLng: orderType === "DELIVERY" ? userLocation?.lng ?? null : null,
          notes: notes.trim() || null,
          couponCode: coupon?.code || null,
          source: "WEB",
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
            selectedOptionIds: item.selectedAddons.map((a) => a.optionId),
            instructions: item.instructions,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order. Please check your details.");
        return;
      }

      const orderNumber = data.order.orderNumber as string;
      addRecentOrderNumber(orderNumber);
      clearCart();
      onClose();
      router.push(`/track/${orderNumber}`);
    } catch {
      setError("Network error while placing order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[820px] max-h-[94vh] bg-white rounded-t-[30px] sm:rounded-[30px] shadow-2xl overflow-hidden flex flex-col animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.06] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Express Checkout
            </h2>
            <p className="text-[12px] text-[#6e6e73] mt-0.5 inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#d71920]" />
              Routing to <strong className="text-[#1d1d1f]">{activeBranch?.name}</strong> (
              {activeBranch?.code})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handlePlaceOrder} className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left form column */}
            <div className="md:col-span-7 p-6 space-y-4 md:border-r border-black/[0.06]">
              {/* Order Type */}
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#f5f5f7]">
                <button
                  type="button"
                  onClick={() => setOrderType("DELIVERY")}
                  className={`flex items-center justify-center gap-2 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                    orderType === "DELIVERY"
                      ? "bg-white text-[#1d1d1f] shadow-xs"
                      : "text-[#6e6e73]"
                  }`}
                >
                  <Truck className="w-4 h-4 text-[#d71920]" /> Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("PICKUP")}
                  className={`flex items-center justify-center gap-2 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                    orderType === "PICKUP"
                      ? "bg-white text-[#1d1d1f] shadow-xs"
                      : "text-[#6e6e73]"
                  }`}
                >
                  <Store className="w-4 h-4 text-[#d71920]" /> Counter Pickup
                </button>
              </div>

              {/* Branch Selector */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5">
                  Fulfilling Branch *
                </label>
                <select
                  value={activeBranch?.id || ""}
                  onChange={(e) => {
                    const found = branches.find((b) => b.id === e.target.value) || null;
                    setSelectedBranch(found);
                  }}
                  className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] font-medium focus:outline-none focus:border-[#111113] focus:bg-white"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.code}] {b.name} — {b.city} {b.isOpen ? "" : "(Closed)"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ali Hassan"
                    className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
                  />
                </div>
              </div>

              {/* Delivery Fields + GPS Pin */}
              {orderType === "DELIVERY" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[12px] font-semibold text-[#1d1d1f]">
                      Delivery Area ({activeBranch?.city}) *
                    </label>
                    <button
                      type="button"
                      onClick={handlePinGps}
                      disabled={locating}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                    >
                      {locating ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Navigation className="w-3 h-3" />
                      )}
                      {userLocation ? "Refresh GPS Pin" : "Auto-Detect GPS"}
                    </button>
                  </div>

                  <select
                    value={activeArea?.id || ""}
                    onChange={(e) => {
                      const found = branchAreas.find((a) => a.id === e.target.value) || null;
                      setSelectedArea(found);
                    }}
                    className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] focus:outline-none focus:border-[#111113] focus:bg-white"
                  >
                    {branchAreas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({formatPKR(a.deliveryFee)} · ~{a.estimatedMins} mins)
                      </option>
                    ))}
                  </select>

                  {userLocation ? (
                    <div className="rounded-2xl overflow-hidden border border-emerald-200 bg-emerald-50/40">
                      <iframe
                        title="Customer GPS Pin"
                        src={buildOsmEmbedUrl(userLocation.lat, userLocation.lng, 0.006)}
                        className="w-full h-[110px] border-0"
                        loading="lazy"
                      />
                      <div className="px-3 py-1.5 text-[11px] font-medium text-emerald-800 flex items-center justify-between">
                        <span>
                          ✓ GPS Pin attached ({userLocation.lat.toFixed(4)},{" "}
                          {userLocation.lng.toFixed(4)})
                        </span>
                        <button
                          type="button"
                          onClick={() => setUserLocation(null)}
                          className="text-rose-600 font-semibold cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                      Street / House / Shop Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House #, Street #, Mohalla / Market"
                      className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                        Nearest Landmark
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="e.g. Near Masjid / Chowk"
                        className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                        Alternate Phone
                      </label>
                      <input
                        type="tel"
                        value={altPhone}
                        onChange={(e) => setAltPhone(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#f5f5f7] p-4 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#d71920] shrink-0 mt-0.5" />
                  <div className="text-[13px]">
                    <div className="font-semibold text-[#1d1d1f]">
                      Pickup at {activeBranch?.name}
                    </div>
                    <p className="text-[#6e6e73] mt-0.5">{activeBranch?.address}</p>
                    <p className="text-emerald-700 font-medium mt-1">Estimated ready time: ~20 mins</p>
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "COD", label: "Cash", icon: Banknote },
                      { id: "JAZZCASH", label: "JazzCash", icon: Smartphone },
                      { id: "EASYPAISA", label: "EasyPaisa", icon: CreditCard },
                    ] as const
                  ).map((pm) => {
                    const Icon = pm.icon;
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`p-3 rounded-2xl border flex flex-col items-center gap-1 text-[12px] font-semibold transition-all cursor-pointer ${
                          active
                            ? "border-[#111113] bg-[#111113] text-white"
                            : "border-black/[0.08] bg-[#fbfbfd] text-[#1d1d1f]"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod !== "COD" ? (
                  <div className="mt-2.5 p-3 rounded-2xl bg-[#f5f5f7] space-y-2">
                    <p className="text-[12px] text-[#6e6e73]">
                      Send <strong className="text-[#1d1d1f]">{formatPKR(total)}</strong> via{" "}
                      {paymentMethod} to{" "}
                      <strong className="text-[#1d1d1f]">
                        {activeBranch?.phonePrimary || store.phonePrimary}
                      </strong>{" "}
                      ({activeBranch?.name}):
                    </p>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="Transaction / TID Reference (Optional)"
                      className="w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                ) : null}
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                  Rider Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Call upon arrival, bring change for Rs. 5,000"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2 text-[13px]"
                />
              </div>

              {error ? (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-[13px] text-rose-700 font-medium">
                  {error}
                </div>
              ) : null}
            </div>

            {/* Right summary column */}
            <div className="md:col-span-5 p-6 bg-[#fbfbfd] flex flex-col justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] mb-3">
                  Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
                </h3>
                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.cartKey} className="flex justify-between gap-2 text-[13px]">
                      <div className="min-w-0">
                        <div className="font-medium text-[#1d1d1f] truncate">
                          {item.quantity}× {item.productName}
                        </div>
                        {item.variantName ? (
                          <div className="text-[11px] text-[#6e6e73]">{item.variantName}</div>
                        ) : null}
                        {item.selectedAddons.length > 0 ? (
                          <div className="text-[11px] text-[#86868b] truncate">
                            {item.selectedAddons.map((a) => a.optionName).join(", ")}
                          </div>
                        ) : null}
                      </div>
                      <span className="font-semibold text-[#1d1d1f] tabular-nums shrink-0">
                        {formatPKR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-black/[0.06] space-y-2 text-[13px] tabular-nums">
                  <div className="flex justify-between text-[#6e6e73]">
                    <span>Subtotal</span>
                    <span className="text-[#1d1d1f] font-medium">{formatPKR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6e6e73]">
                    <span>Delivery Fee</span>
                    <span className={deliveryFee === 0 ? "text-emerald-700 font-semibold" : "text-[#1d1d1f]"}>
                      {deliveryFee === 0 ? "Free" : formatPKR(deliveryFee)}
                    </span>
                  </div>
                  {discount > 0 ? (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Discount ({coupon?.code})</span>
                      <span>-{formatPKR(discount)}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between pt-2.5 border-t border-black/[0.08] text-[17px] font-semibold text-[#1d1d1f]">
                    <span>Grand Total</span>
                    <span>{formatPKR(total)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="w-full py-3.5 px-6 rounded-full bg-[#d71920] hover:bg-[#b8141a] disabled:opacity-50 text-white text-[15px] font-semibold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending to {activeBranch?.code}...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Place Order · {formatPKR(total)}
                    </>
                  )}
                </button>
                <p className="text-[11px] text-center text-[#86868b] inline-flex items-center justify-center gap-1 w-full">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Isolated Branch Routing · Rider GPS Pin Enabled
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
