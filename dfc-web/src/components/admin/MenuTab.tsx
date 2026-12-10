"use client";

import React, { useState } from "react";
import { Edit3, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { formatPKR, type AddonGroupDTO, type ProductDTO } from "@/lib/types";

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}

interface MenuTabProps {
  products: ProductDTO[];
  categories: AdminCategory[];
  addonGroups: AddonGroupDTO[];
  selectedBranchId: string;
  onReload: () => Promise<void>;
}

const PRESET_IMAGES = [
  { label: "Crown Crust Pizza", url: "/images/pizza-crown.jpg" },
  { label: "Chicken Tikka Pizza", url: "/images/pizza-tikka.jpg" },
  { label: "Extreme Supreme Pizza", url: "/images/pizza-extreme.jpg" },
  { label: "Crispy Zinger Burger", url: "/images/burger-zinger.jpg" },
  { label: "Fried Chicken & Wings", url: "/images/fried-chicken-wings.jpg" },
  { label: "Rolls & Sandwiches", url: "/images/roll-sandwich.jpg" },
  { label: "Pasta & Loaded Fries", url: "/images/pasta-fries.jpg" },
  { label: "Family Feast Deal", url: "/images/deal-family-feast.jpg" },
];

export function MenuTab({
  products,
  categories,
  addonGroups,
  selectedBranchId,
  onReload,
}: MenuTabProps) {
  const [selectedCat, setSelectedCat] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Category creation state
  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  // Product form state
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/pizza-tikka.jpg");
  const [basePrice, setBasePrice] = useState("550");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [badge, setBadge] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [isDeal, setIsDeal] = useState(false);
  const [isSpicy, setIsSpicy] = useState(false);
  const [variants, setVariants] = useState<Array<{ name: string; price: string }>>([]);
  const [selectedAddonGroupIds, setSelectedAddonGroupIds] = useState<string[]>([]);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setCategoryId(categories[0]?.id || "");
    setDescription("");
    setImageUrl("/images/pizza-tikka.jpg");
    setBasePrice("550");
    setCompareAtPrice("");
    setBadge("");
    setIsFeatured(false);
    setIsPopular(false);
    setIsDeal(false);
    setIsSpicy(false);
    setVariants([]);
    setSelectedAddonGroupIds([]);
    setModalOpen(true);
  };

  const openEditModal = (p: ProductDTO) => {
    setEditing(p);
    setName(p.name);
    setCategoryId(p.categoryId);
    setDescription(p.description);
    setImageUrl(p.imageUrl);
    setBasePrice(String(p.basePrice));
    setCompareAtPrice(p.compareAtPrice ? String(p.compareAtPrice) : "");
    setBadge(p.badge || "");
    setIsFeatured(p.isFeatured);
    setIsPopular(p.isPopular);
    setIsDeal(p.isDeal);
    setIsSpicy(p.isSpicy);
    setVariants(p.variants.map((v) => ({ name: v.name, price: String(v.price) })));
    setSelectedAddonGroupIds(p.addonGroups.map((g) => g.id));
    setModalOpen(true);
  };

  const handleUploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/v1/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setImageUrl(data.url);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        categoryId,
        description,
        imageUrl,
        basePrice: Number(basePrice),
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
        badge: badge.trim() || null,
        isFeatured,
        isPopular,
        isDeal,
        isSpicy,
        variants: variants
          .filter((v) => v.name.trim() && Number(v.price) > 0)
          .map((v, i) => ({ name: v.name.trim(), price: Number(v.price), isDefault: i === 0 })),
        addonGroupIds: selectedAddonGroupIds,
      };

      const url = editing ? `/api/v1/admin/products/${editing.id}` : "/api/v1/admin/products";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setModalOpen(false);
        await onReload();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (p: ProductDTO) => {
    if (selectedBranchId && selectedBranchId !== "ALL") {
      await fetch("/api/v1/admin/products/branch-stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: selectedBranchId,
          productId: p.id,
          isAvailable: !(p.branchAvailable ?? p.isAvailable),
        }),
      });
    } else {
      await fetch(`/api/v1/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !p.isAvailable }),
      });
    }
    await onReload();
  };

  const deleteProduct = async (p: ProductDTO) => {
    if (!confirm(`Delete "${p.name}" from DFC menu?`)) return;
    await fetch(`/api/v1/admin/products/${p.id}`, { method: "DELETE" });
    await onReload();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch("/api/v1/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      if (res.ok) {
        setNewCatName("");
        await onReload();
      }
    } finally {
      setAddingCat(false);
    }
  };

  const filtered = products.filter((p) => {
    if (selectedCat !== "ALL" && p.categoryId !== selectedCat) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat("ALL")}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${
              selectedCat === "ALL"
                ? "bg-[#111113] text-white"
                : "bg-white border border-black/[0.08] text-[#6e6e73]"
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCat(c.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${
                selectedCat === c.id
                  ? "bg-[#111113] text-white"
                  : "bg-white border border-black/[0.08] text-[#6e6e73]"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-[220px]">
            <Search className="w-4 h-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-white border border-black/[0.08] text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#d71920] hover:bg-[#b8141a] text-white text-[13px] font-semibold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Item / Deal
          </button>
        </div>
      </div>

      {/* Quick Category Creator */}
      <form
        onSubmit={handleCreateCategory}
        className="rounded-2xl bg-white border border-black/[0.06] p-4 flex flex-wrap items-center gap-3"
      >
        <span className="text-[12px] font-semibold text-[#6e6e73] uppercase tracking-wider">
          New Category
        </span>
        <input
          type="text"
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder="e.g. Midnight Deals or Desserts"
          className="flex-1 min-w-[200px] rounded-xl border border-black/[0.08] bg-[#fbfbfd] px-3.5 py-2 text-[13px]"
        />
        <button
          type="submit"
          disabled={addingCat || !newCatName.trim()}
          className="px-4 py-2 rounded-full bg-[#111113] text-white text-[12px] font-semibold disabled:opacity-40 cursor-pointer"
        >
          {addingCat ? "Adding..." : "+ Create Category"}
        </button>
      </form>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div
            key={p.id}
            className={`rounded-[22px] bg-white border border-black/[0.06] p-4 flex gap-3.5 transition-opacity ${
              !p.isAvailable ? "opacity-60" : ""
            }`}
          >
            <img
              src={p.imageUrl}
              alt={p.name}
              className="w-20 h-20 rounded-2xl object-cover bg-[#f5f5f7] shrink-0"
            />
            <div className="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f] truncate">{p.name}</h3>
                  <button
                    type="button"
                    onClick={() => toggleAvailability(p)}
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${
                      p.isAvailable
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {p.isAvailable ? "In Stock" : "Sold Out"}
                  </button>
                </div>
                <div className="text-[12px] text-[#6e6e73] mt-0.5">
                  {p.categoryName} ·{" "}
                  <span className="font-semibold text-[#1d1d1f] tabular-nums">
                    {formatPKR(p.basePrice)}
                  </span>
                  {p.variants.length > 0 ? ` (${p.variants.length} sizes)` : ""}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 flex-wrap">
                  {p.badge ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[10px] font-semibold text-[#1d1d1f]">
                      {p.badge}
                    </span>
                  ) : null}
                  {p.isDeal ? (
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-[10px] font-semibold text-amber-800">
                      Deal
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(p)}
                    className="p-1.5 rounded-full hover:bg-[#f5f5f7] text-[#1d1d1f] cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteProduct(p)}
                    className="p-1.5 rounded-full hover:bg-rose-50 text-rose-600 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Product Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-[640px] max-h-[92vh] bg-white rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-[#1d1d1f]">
                {editing ? `Edit ${editing.name}` : "Add New Menu Item / Deal"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Item Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Behari Kabab Pizza"
                    className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Base Price (PKR) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Old Price (Optional)</label>
                  <input
                    type="number"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="e.g. 1650"
                    className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Badge Label</label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. Best Seller"
                    className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                  />
                </div>
              </div>

              {/* Image Picker + Upload */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5">Food Photo</label>
                <div className="flex items-center gap-3">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-14 h-14 rounded-xl object-cover bg-[#f5f5f7] border border-black/[0.08]"
                  />
                  <select
                    value={PRESET_IMAGES.some((i) => i.url === imageUrl) ? imageUrl : ""}
                    onChange={(e) => e.target.value && setImageUrl(e.target.value)}
                    className="flex-1 rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  >
                    <option value="">Choose studio preset photo...</option>
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                  <label className="px-3.5 py-2 rounded-xl bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-4 pt-1 text-[13px]">
                {[
                  { label: "Popular", val: isPopular, set: setIsPopular },
                  { label: "Featured", val: isFeatured, set: setIsFeatured },
                  { label: "Combo Deal", val: isDeal, set: setIsDeal },
                  { label: "Spicy", val: isSpicy, set: setIsSpicy },
                ].map((f) => (
                  <label key={f.label} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={f.val}
                      onChange={(e) => f.set(e.target.checked)}
                      className="rounded"
                    />
                    <span>{f.label}</span>
                  </label>
                ))}
              </div>

              {/* Variants */}
              <div className="pt-2 border-t border-black/[0.06]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-semibold">Sizes / Variants (Optional)</span>
                  <button
                    type="button"
                    onClick={() => setVariants((v) => [...v, { name: "", price: "" }])}
                    className="text-[12px] font-semibold text-[#d71920] cursor-pointer"
                  >
                    + Add Size
                  </button>
                </div>
                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                          )
                        }
                        placeholder='e.g. Medium (10")'
                        className="flex-1 rounded-xl border border-black/[0.1] px-3 py-1.5 text-[13px]"
                      />
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, price: e.target.value } : item))
                          )
                        }
                        placeholder="Price"
                        className="w-28 rounded-xl border border-black/[0.1] px-3 py-1.5 text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Addon Groups */}
              <div className="pt-2 border-t border-black/[0.06]">
                <div className="text-[12px] font-semibold mb-2">
                  Customization Options (Crusts, Deal Flavors, Drinks, Dips)
                </div>
                <div className="flex flex-wrap gap-2">
                  {addonGroups.map((g) => {
                    const active = selectedAddonGroupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setSelectedAddonGroupIds((prev) =>
                            prev.includes(g.id)
                              ? prev.filter((id) => id !== g.id)
                              : [...prev, g.id]
                          )
                        }
                        className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#111113] text-white border-[#111113]"
                            : "bg-[#f5f5f7] text-[#1d1d1f] border-transparent"
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-[#f5f5f7] text-[13px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold cursor-pointer"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
