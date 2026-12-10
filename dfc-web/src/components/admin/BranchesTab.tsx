"use client";

import React, { useState } from "react";
import {
  ArrowRightLeft,
  Bike,
  Building2,
  Edit3,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Power,
  ShoppingBag,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { buildGoogleMapsPinUrl } from "@/lib/geo";
import { formatPKR, type BranchDTO } from "@/lib/types";

interface BranchesTabProps {
  branches: BranchDTO[];
  isSuperAdmin: boolean;
  activeBranchId: string;
  onSwitchBranch: (branchId: string) => void;
  onReload: () => Promise<void>;
}

export function BranchesTab({
  branches,
  isSuperAdmin,
  activeBranchId,
  onSwitchBranch,
  onReload,
}: BranchesTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Branch create / edit form
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("30.6737");
  const [longitude, setLongitude] = useState("73.6488");
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState("12");
  const [phonePrimary, setPhonePrimary] = useState("");
  const [openingTime, setOpeningTime] = useState("10:00 AM");
  const [closingTime, setClosingTime] = useState("01:00 AM");
  const [minOrderAmount, setMinOrderAmount] = useState("350");
  const [defaultDeliveryFee, setDefaultDeliveryFee] = useState("100");
  const [deliveryTimeMins, setDeliveryTimeMins] = useState("35");
  const [managerEmail, setManagerEmail] = useState("");
  const [managerPassword, setManagerPassword] = useState("");

  // Quick Manager Modal
  const [managerModalBranch, setManagerModalBranch] = useState<BranchDTO | null>(null);
  const [mgrName, setMgrName] = useState("");
  const [mgrEmail, setMgrEmail] = useState("");
  const [mgrPass, setMgrPass] = useState("");
  const [mgrMsg, setMgrMsg] = useState<string | null>(null);

  // Inline new area per branch
  const [areaDrafts, setAreaDrafts] = useState<
    Record<string, { name: string; fee: string; mins: string }>
  >({});

  const openNewModal = () => {
    setEditingBranch(null);
    setCode(`BR-0${branches.length + 1}`);
    setName("");
    setCity("");
    setAddress("");
    setLatitude("31.5204");
    setLongitude("74.3587");
    setDeliveryRadiusKm("12");
    setPhonePrimary("");
    setOpeningTime("10:00 AM");
    setClosingTime("01:00 AM");
    setMinOrderAmount("350");
    setDefaultDeliveryFee("100");
    setDeliveryTimeMins("35");
    setManagerEmail("");
    setManagerPassword("");
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (b: BranchDTO) => {
    setEditingBranch(b);
    setCode(b.code);
    setName(b.name);
    setCity(b.city);
    setAddress(b.address);
    setLatitude(String(b.latitude));
    setLongitude(String(b.longitude));
    setDeliveryRadiusKm(String(b.deliveryRadiusKm));
    setPhonePrimary(b.phonePrimary);
    setOpeningTime(b.openingTime);
    setClosingTime(b.closingTime);
    setMinOrderAmount(String(b.minOrderAmount));
    setDefaultDeliveryFee(String(b.defaultDeliveryFee));
    setDeliveryTimeMins(String(b.deliveryTimeMins));
    setManagerEmail("");
    setManagerPassword("");
    setError(null);
    setModalOpen(true);
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
    });
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingBranch
        ? `/api/v1/admin/branches/${editingBranch.id}`
        : "/api/v1/admin/branches";
      const method = editingBranch ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name,
          city,
          address,
          latitude: Number(latitude),
          longitude: Number(longitude),
          deliveryRadiusKm: Number(deliveryRadiusKm),
          phonePrimary,
          openingTime,
          closingTime,
          minOrderAmount: Number(minOrderAmount),
          defaultDeliveryFee: Number(defaultDeliveryFee),
          deliveryTimeMins: Number(deliveryTimeMins),
          ...(!editingBranch
            ? {
                managerEmail: managerEmail.trim() || undefined,
                managerPassword: managerPassword || undefined,
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save branch");
        return;
      }
      setModalOpen(false);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managerModalBranch) return;
    setMgrMsg(null);
    const res = await fetch(`/api/v1/admin/branches/${managerModalBranch.id}/managers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: mgrName, email: mgrEmail, password: mgrPass }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMgrMsg(data.error || "Failed to save manager");
      return;
    }
    setMgrMsg(`✓ Saved login for ${data.manager.email}`);
    setMgrName("");
    setMgrEmail("");
    setMgrPass("");
  };

  const toggleBranchOpen = async (b: BranchDTO) => {
    await fetch(`/api/v1/admin/branches/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOpen: !b.isOpen }),
    });
    await onReload();
  };

  const handleAddArea = async (branchId: string) => {
    const draft = areaDrafts[branchId];
    if (!draft?.name?.trim()) return;
    await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPSERT_AREA",
        branchId,
        name: draft.name.trim(),
        deliveryFee: Number(draft.fee || 100),
        estimatedMins: Number(draft.mins || 30),
      }),
    });
    setAreaDrafts((prev) => ({ ...prev, [branchId]: { name: "", fee: "100", mins: "30" } }));
    await onReload();
  };

  const handleDeleteArea = async (areaId: string) => {
    await fetch("/api/v1/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_AREA", id: areaId }),
    });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[#6e6e73] max-w-[680px]">
          Click <strong>Switch to Branch</strong> on any branch card to enter that branch&apos;s
          isolated Admin Panel (orders, riders, zones, per-branch stock & revenue).
        </p>
        {isSuperAdmin ? (
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#d71920] hover:bg-[#b8141a] text-white text-[13px] font-semibold cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add New Branch
          </button>
        ) : null}
      </div>

      {/* Branches Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {branches.map((b) => {
          const isCurrentScope = activeBranchId === b.id;
          const draft = areaDrafts[b.id] || {
            name: "",
            fee: String(b.defaultDeliveryFee),
            mins: String(b.deliveryTimeMins),
          };
          return (
            <div
              key={b.id}
              className={`rounded-[26px] bg-white border p-6 space-y-5 shadow-xs transition-all ${
                isCurrentScope
                  ? "border-[#111113] ring-2 ring-[#111113]/10"
                  : "border-black/[0.06]"
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#111113] text-white text-[11px] font-bold">
                      {b.code}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f5f5f7] text-[11px] font-semibold text-[#1d1d1f]">
                      {b.city}
                    </span>
                    {isCurrentScope ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#d71920]/10 text-[#d71920] text-[11px] font-bold">
                        ● Active Panel View
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#1d1d1f] mt-2">
                    {b.name}
                  </h3>
                  <p className="text-[13px] text-[#6e6e73] mt-0.5">{b.address}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleBranchOpen(b)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[12px] font-semibold cursor-pointer ${
                    b.isOpen
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {b.isOpen ? "Open" : "Closed"}
                </button>
              </div>

              {/* Action Buttons Row: Switch Branch + Edit + Manager + Storefront */}
              <div className="flex flex-wrap items-center gap-2">
                {isSuperAdmin ? (
                  <button
                    type="button"
                    onClick={() => onSwitchBranch(isCurrentScope ? "ALL" : b.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                      isCurrentScope
                        ? "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]"
                        : "bg-[#111113] hover:bg-[#d71920] text-white"
                    }`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    {isCurrentScope ? "Exit to All Branches" : `Switch to ${b.code}`}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => openEditModal(b)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] font-semibold text-[#1d1d1f] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Branch
                </button>

                {isSuperAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setManagerModalBranch(b);
                      setMgrMsg(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] font-semibold text-[#1d1d1f] cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Manager Login
                  </button>
                ) : null}

                <a
                  href={`/?branch=${encodeURIComponent(b.code)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-[12px] font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
                >
                  Store Link <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Quick Stats & GPS */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-[#fbfbfd] border border-black/[0.05] py-2.5 px-2">
                  <div className="text-[18px] font-semibold text-[#1d1d1f] tabular-nums inline-flex items-center gap-1">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#d71920]" />
                    {b._count?.orders ?? 0}
                  </div>
                  <div className="text-[11px] text-[#86868b]">Orders</div>
                </div>
                <div className="rounded-2xl bg-[#fbfbfd] border border-black/[0.05] py-2.5 px-2">
                  <div className="text-[18px] font-semibold text-[#1d1d1f] tabular-nums inline-flex items-center gap-1">
                    <Bike className="w-3.5 h-3.5 text-blue-600" />
                    {b._count?.riders ?? 0}
                  </div>
                  <div className="text-[11px] text-[#86868b]">Riders</div>
                </div>
                <div className="rounded-2xl bg-[#fbfbfd] border border-black/[0.05] py-2.5 px-2">
                  <div className="text-[18px] font-semibold text-[#1d1d1f] tabular-nums inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {b.deliveryAreas?.length ?? 0}
                  </div>
                  <div className="text-[11px] text-[#86868b]">Zones</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6e6e73] pt-1 border-t border-black/[0.05]">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#1d1d1f]" />
                  {b.phonePrimary} · {b.openingTime} – {b.closingTime} · {b.deliveryRadiusKm}km
                </span>
                <a
                  href={buildGoogleMapsPinUrl(b.latitude, b.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#d71920] font-semibold hover:underline"
                >
                  GPS ({b.latitude.toFixed(3)}, {b.longitude.toFixed(3)}){" "}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Branch Delivery Areas */}
              <div className="pt-3 border-t border-black/[0.05] space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
                  {b.city} Delivery Zones (Auto-Connects Customers to {b.code})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(b.deliveryAreas || []).map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5f5f7] text-[12px] text-[#1d1d1f]"
                    >
                      <span className="font-medium">{a.name}</span>
                      <span className="text-[#86868b] tabular-nums">
                        ({formatPKR(a.deliveryFee)})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteArea(a.id)}
                        className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        title="Remove zone"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add zone inline */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) =>
                      setAreaDrafts((prev) => ({
                        ...prev,
                        [b.id]: { ...draft, name: e.target.value },
                      }))
                    }
                    placeholder={`Add ${b.city} area...`}
                    className="flex-1 min-w-[150px] rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3 py-1.5 text-[12px]"
                  />
                  <input
                    type="number"
                    value={draft.fee}
                    onChange={(e) =>
                      setAreaDrafts((prev) => ({
                        ...prev,
                        [b.id]: { ...draft, fee: e.target.value },
                      }))
                    }
                    placeholder="Fee"
                    className="w-20 rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-2.5 py-1.5 text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddArea(b.id)}
                    className="px-3.5 py-1.5 rounded-full bg-[#111113] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    + Zone
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Branch Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-[600px] max-h-[92vh] bg-white rounded-[28px] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#d71920]" />
                <h2 className="text-[18px] font-semibold text-[#1d1d1f]">
                  {editingBranch ? `Edit ${editingBranch.code} · ${editingBranch.city}` : "Launch New DFC Branch"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Branch Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingBranch)}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="BR-04"
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px] font-mono uppercase disabled:bg-[#f5f5f7]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Pakpattan, Lahore, Multan"
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Branch Display Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. DFC Lahore — Branch 4 (Johar Town)"
                  className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Full Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Main Boulevard, Near Landmark, City"
                  className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2 text-[14px]"
                />
              </div>

              {/* GPS Coordinates */}
              <div className="rounded-2xl bg-[#f5f5f7] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#1d1d1f]">
                    Branch GPS Pin (for Auto-Nearest Matching)
                  </span>
                  <button
                    type="button"
                    onClick={handleUseCurrentGps}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#111113] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Navigation className="w-3 h-3" /> Use My GPS
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#6e6e73] mb-1">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      className="w-full rounded-xl border border-black/[0.1] bg-white px-2.5 py-1.5 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6e6e73] mb-1">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      className="w-full rounded-xl border border-black/[0.1] bg-white px-2.5 py-1.5 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6e6e73] mb-1">Radius (km)</label>
                    <input
                      type="number"
                      value={deliveryRadiusKm}
                      onChange={(e) => setDeliveryRadiusKm(e.target.value)}
                      className="w-full rounded-xl border border-black/[0.1] bg-white px-2.5 py-1.5 text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold mb-1">Branch Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phonePrimary}
                    onChange={(e) => setPhonePrimary(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Opens</label>
                  <input
                    type="text"
                    value={openingTime}
                    onChange={(e) => setOpeningTime(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Closes</label>
                  <input
                    type="text"
                    value={closingTime}
                    onChange={(e) => setClosingTime(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Min Order (PKR)</label>
                  <input
                    type="number"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Delivery Fee (PKR)</label>
                  <input
                    type="number"
                    value={defaultDeliveryFee}
                    onChange={(e) => setDefaultDeliveryFee(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Est. Time (mins)</label>
                  <input
                    type="number"
                    value={deliveryTimeMins}
                    onChange={(e) => setDeliveryTimeMins(e.target.value)}
                    className="w-full rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              {!editingBranch ? (
                <div className="rounded-2xl border border-black/[0.08] p-4 space-y-2.5">
                  <div className="text-[12px] font-semibold text-[#1d1d1f]">
                    Create Isolated Branch Manager Account (Optional)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="email"
                      value={managerEmail}
                      onChange={(e) => setManagerEmail(e.target.value)}
                      placeholder="e.g. branch4@dfcdepalpur.pk"
                      className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                    />
                    <input
                      type="text"
                      value={managerPassword}
                      onChange={(e) => setManagerPassword(e.target.value)}
                      placeholder="Password (min 6 chars)"
                      className="rounded-xl border border-black/[0.1] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>
              ) : null}

              {error ? (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[12px] text-rose-700 font-medium">
                  {error}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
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
                  {saving ? "Saving..." : editingBranch ? "Save Changes" : "Create Branch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Branch Manager Login Provisioning Modal */}
      {managerModalBranch ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setManagerModalBranch(null)}
        >
          <div
            className="w-full max-w-[440px] bg-white rounded-[28px] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-semibold text-[#1d1d1f]">
                  Branch Manager Account
                </h3>
                <p className="text-[12px] text-[#6e6e73]">
                  Isolated access for {managerModalBranch.code} · {managerModalBranch.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagerModalBranch(null)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateManager} className="space-y-3">
              <input
                type="text"
                required
                value={mgrName}
                onChange={(e) => setMgrName(e.target.value)}
                placeholder="Manager Name"
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2.5 text-[13px]"
              />
              <input
                type="email"
                required
                value={mgrEmail}
                onChange={(e) => setMgrEmail(e.target.value)}
                placeholder="manager@dfcdepalpur.pk"
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2.5 text-[13px]"
              />
              <input
                type="text"
                required
                minLength={6}
                value={mgrPass}
                onChange={(e) => setMgrPass(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2.5 text-[13px]"
              />
              {mgrMsg ? (
                <div className="text-[12px] font-semibold text-emerald-700">{mgrMsg}</div>
              ) : null}
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold cursor-pointer"
              >
                Save / Reset Manager Login
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
