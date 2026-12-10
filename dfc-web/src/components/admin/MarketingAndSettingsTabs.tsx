"use client";

import React, { useState } from "react";
import { MapPin, Plus, Save, Tag, Trash2 } from "lucide-react";
import {
  formatPKR,
  type BannerDTO,
  type BranchDTO,
  type CouponDTO,
  type DeliveryAreaDTO,
  type StoreSettingsDTO,
} from "@/lib/types";

interface MarketingTabProps {
  coupons: CouponDTO[];
  banners: BannerDTO[];
  onReload: () => Promise<void>;
}

export function MarketingTab({ coupons, banners, onReload }: MarketingTabProps) {
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FLAT">("PERCENT");
  const [discountValue, setDiscountValue] = useState("15");
  const [minOrderAmount, setMinOrderAmount] = useState("800");
  const [creating, setCreating] = useState(false);

  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerBadge, setBannerBadge] = useState("Limited Offer");
  const [bannerImage, setBannerImage] = useState("/images/hero-crown-crust.jpg");

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/v1/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.toUpperCase(),
          title,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: Number(minOrderAmount),
        }),
      });
      if (res.ok) {
        setCode("");
        setTitle("");
        await onReload();
      }
    } finally {
      setCreating(false);
    }
  };

  const toggleCoupon = async (c: CouponDTO) => {
    await fetch("/api/v1/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    await onReload();
  };

  const deleteCoupon = async (id: string) => {
    await fetch(`/api/v1/admin/coupons?id=${id}`, { method: "DELETE" });
    await onReload();
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim()) return;
    await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPSERT_BANNER",
        title: bannerTitle,
        subtitle: bannerSubtitle,
        badge: bannerBadge,
        imageUrl: bannerImage,
      }),
    });
    setBannerTitle("");
    setBannerSubtitle("");
    await onReload();
  };

  const deleteBanner = async (id: string) => {
    await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_BANNER", id }),
    });
    await onReload();
  };

  return (
    <div className="space-y-8">
      {/* Promo Coupons */}
      <section className="rounded-[26px] bg-white border border-black/[0.06] p-6 space-y-5">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1d1d1f]">Promo & Voucher Codes</h2>
          <p className="text-[13px] text-[#6e6e73]">
            Coupons work automatically across both the Website and the Flutter App.
          </p>
        </div>

        <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g. EID20)"
            className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px] uppercase font-mono"
          />
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g. 20% Weekend Off)"
            className="sm:col-span-2 rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FLAT")}
            className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
          >
            <option value="PERCENT">Percent (%)</option>
            <option value="FLAT">Flat (PKR)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            placeholder="Value"
            className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold px-4 py-2 cursor-pointer"
          >
            + Add Code
          </button>
          <div className="sm:col-span-6 flex items-center gap-2 text-[12px] text-[#6e6e73]">
            <span>Min order amount (PKR):</span>
            <input
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-28 rounded-lg border border-black/[0.1] px-2.5 py-1 text-[12px] text-[#1d1d1f]"
            />
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-black/[0.07] p-4 flex items-start justify-between gap-3 bg-[#fbfbfd]"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono font-bold text-[14px] text-[#d71920]">
                  <Tag className="w-3.5 h-3.5" />
                  {c.code}
                </div>
                <div className="text-[13px] font-semibold text-[#1d1d1f] mt-1">{c.title}</div>
                <div className="text-[12px] text-[#6e6e73] mt-0.5 tabular-nums">
                  {c.discountType === "PERCENT" ? `${c.discountValue}% off` : formatPKR(c.discountValue)} ·
                  Min {formatPKR(c.minOrderAmount)} · Used {c.usedCount}×
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => toggleCoupon(c)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                    c.isActive ? "bg-emerald-50 text-emerald-700" : "bg-black/10 text-[#6e6e73]"
                  }`}
                >
                  {c.isActive ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCoupon(c.id)}
                  className="text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hero Banners */}
      <section className="rounded-[26px] bg-white border border-black/[0.06] p-6 space-y-5">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1d1d1f]">Homepage & App Hero Banners</h2>
          <p className="text-[13px] text-[#6e6e73]">
            Promotional slides rendered in the website hero carousel and Flutter home banner.
          </p>
        </div>

        <form onSubmit={handleAddBanner} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            required
            value={bannerTitle}
            onChange={(e) => setBannerTitle(e.target.value)}
            placeholder="Headline (e.g. Midnight Pizza Offer)"
            className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
          />
          <input
            type="text"
            value={bannerSubtitle}
            onChange={(e) => setBannerSubtitle(e.target.value)}
            placeholder="Subtitle description"
            className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
          />
          <select
            value={bannerImage}
            onChange={(e) => setBannerImage(e.target.value)}
            className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
          >
            <option value="/images/hero-crown-crust.jpg">Crown Crust Hero</option>
            <option value="/images/hero-zinger-combo.jpg">Zinger Combo Hero</option>
            <option value="/images/deal-family-feast.jpg">Family Feast Hero</option>
          </select>
          <button
            type="submit"
            className="rounded-full bg-[#111113] text-white text-[13px] font-semibold px-4 py-2 cursor-pointer"
          >
            + Add Banner
          </button>
          <input
            type="text"
            value={bannerBadge}
            onChange={(e) => setBannerBadge(e.target.value)}
            placeholder="Badge text"
            className="rounded-xl border border-black/[0.1] px-3 py-1.5 text-[12px]"
          />
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {banners.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl overflow-hidden border border-black/[0.07] bg-[#fbfbfd]"
            >
              <img src={b.imageUrl} alt={b.title} className="h-32 w-full object-cover" />
              <div className="p-4 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#d71920]">
                    {b.badge}
                  </span>
                  <div className="font-semibold text-[14px] text-[#1d1d1f] truncate">{b.title}</div>
                  <p className="text-[12px] text-[#6e6e73] line-clamp-2 mt-0.5">{b.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteBanner(b.id)}
                  className="text-rose-600 p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

interface SettingsTabProps {
  store: StoreSettingsDTO;
  areas: DeliveryAreaDTO[];
  branches: BranchDTO[];
  selectedBranchId: string;
  onReload: () => Promise<void>;
}

export function SettingsTab({
  store,
  areas,
  branches,
  selectedBranchId,
  onReload,
}: SettingsTabProps) {
  const scopedBranch =
    selectedBranchId !== "ALL"
      ? branches.find((b) => b.id === selectedBranchId) || null
      : null;

  const [form, setForm] = useState(store);
  const [branchForm, setBranchForm] = useState(scopedBranch);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  React.useEffect(() => {
    setBranchForm(scopedBranch);
    setSavedNotice(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedBranch?.id]);

  const [areaBranchId, setAreaBranchId] = useState(
    selectedBranchId !== "ALL" ? selectedBranchId : branches[0]?.id || ""
  );
  const [newAreaName, setNewAreaName] = useState("");
  const [newAreaFee, setNewAreaFee] = useState("100");
  const [newAreaMins, setNewAreaMins] = useState("30");

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = branchForm
        ? await fetch(`/api/v1/admin/branches/${branchForm.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(branchForm),
          })
        : await fetch("/api/v1/admin/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(form),
          });
      if (res.ok) {
        setSavedNotice(true);
        await onReload();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBranch =
      selectedBranchId !== "ALL" ? selectedBranchId : areaBranchId || branches[0]?.id;
    if (!newAreaName.trim() || !targetBranch) return;
    await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPSERT_AREA",
        branchId: targetBranch,
        name: newAreaName.trim(),
        deliveryFee: Number(newAreaFee),
        estimatedMins: Number(newAreaMins),
      }),
    });
    setNewAreaName("");
    await onReload();
  };

  const deleteArea = async (id: string) => {
    await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_AREA", id }),
    });
    await onReload();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Store Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="lg:col-span-7 rounded-[26px] bg-white border border-black/[0.06] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1d1d1f]">
              {branchForm ? `${branchForm.code} · ${branchForm.city} Settings` : "Global DFC Brand Settings"}
            </h2>
            <p className="text-[13px] text-[#6e6e73]">
              {branchForm
                ? `Editing isolated settings for ${branchForm.name}`
                : "Live brand configuration for Web & Flutter App"}
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f5f5f7] text-[12px] font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={branchForm ? branchForm.isOpen : form.isOpen}
              onChange={(e) =>
                branchForm
                  ? setBranchForm({ ...branchForm, isOpen: e.target.checked })
                  : setForm({ ...form, isOpen: e.target.checked })
              }
            />
            <span>{(branchForm ? branchForm.isOpen : form.isOpen) ? "Open" : "Paused"}</span>
          </label>
        </div>

        {branchForm ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-semibold mb-1">Branch Name</label>
              <input
                type="text"
                value={branchForm.name}
                onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Branch Primary Mobile</label>
              <input
                type="text"
                value={branchForm.phonePrimary}
                onChange={(e) => setBranchForm({ ...branchForm, phonePrimary: e.target.value })}
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">WhatsApp (923...)</label>
              <input
                type="text"
                value={branchForm.whatsappNumber}
                onChange={(e) => setBranchForm({ ...branchForm, whatsappNumber: e.target.value })}
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Delivery Radius (km)</label>
              <input
                type="number"
                value={branchForm.deliveryRadiusKm}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, deliveryRadiusKm: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Opening Time</label>
              <input
                type="text"
                value={branchForm.openingTime}
                onChange={(e) => setBranchForm({ ...branchForm, openingTime: e.target.value })}
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Closing Time</label>
              <input
                type="text"
                value={branchForm.closingTime}
                onChange={(e) => setBranchForm({ ...branchForm, closingTime: e.target.value })}
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Min Order (PKR)</label>
              <input
                type="number"
                value={branchForm.minOrderAmount}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, minOrderAmount: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Default Delivery Fee (PKR)</label>
              <input
                type="number"
                value={branchForm.defaultDeliveryFee}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, defaultDeliveryFee: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[12px] font-semibold mb-1">Branch Address</label>
              <input
                type="text"
                value={branchForm.address}
                onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
              />
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-semibold mb-1">Restaurant Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Primary Mobile</label>
            <input
              type="text"
              value={form.phonePrimary}
              onChange={(e) => setForm({ ...form, phonePrimary: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Secondary Mobile</label>
            <input
              type="text"
              value={form.phoneSecondary}
              onChange={(e) => setForm({ ...form, phoneSecondary: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">WhatsApp (923...)</label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Opening Time</label>
            <input
              type="text"
              value={form.openingTime}
              onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Closing Time</label>
            <input
              type="text"
              value={form.closingTime}
              onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Min Delivery Order (PKR)</label>
            <input
              type="number"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Default Delivery Fee (PKR)</label>
            <input
              type="number"
              value={form.defaultDeliveryFee}
              onChange={(e) => setForm({ ...form, defaultDeliveryFee: Number(e.target.value) })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-semibold mb-1">HQ Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-semibold mb-1">Top Announcement Strip</label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
            />
          </div>
        </div>
        )}

        <div className="flex items-center justify-between pt-2">
          {savedNotice ? (
            <span className="text-[13px] font-semibold text-emerald-700">✓ Settings saved!</span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>

      {/* Depalpur Delivery Areas */}
      <div className="lg:col-span-5 rounded-[26px] bg-white border border-black/[0.06] p-6 space-y-4">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1d1d1f]">Depalpur Delivery Zones</h2>
          <p className="text-[13px] text-[#6e6e73]">Zone-based fees & estimated times</p>
        </div>

        <form onSubmit={handleAddArea} className="space-y-2.5">
          {selectedBranchId === "ALL" && branches.length > 0 ? (
            <select
              value={areaBranchId || branches[0]?.id || ""}
              onChange={(e) => setAreaBranchId(e.target.value)}
              className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.city}
                </option>
              ))}
            </select>
          ) : null}
          <input
            type="text"
            required
            value={newAreaName}
            onChange={(e) => setNewAreaName(e.target.value)}
            placeholder="Area name (e.g. Grain Market)"
            className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[13px]"
          />
          <div className="flex gap-2">
            <input
              type="number"
              value={newAreaFee}
              onChange={(e) => setNewAreaFee(e.target.value)}
              placeholder="Fee PKR"
              className="flex-1 rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
            />
            <input
              type="number"
              value={newAreaMins}
              onChange={(e) => setNewAreaMins(e.target.value)}
              placeholder="ETA mins"
              className="flex-1 rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#111113] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </form>

        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {areas.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#fbfbfd] border border-black/[0.06] text-[13px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#d71920] shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-[#1d1d1f] truncate">{a.name}</div>
                  <div className="text-[11px] text-[#6e6e73] tabular-nums">
                    {formatPKR(a.deliveryFee)} · ~{a.estimatedMins} mins
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteArea(a.id)}
                className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-full cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
