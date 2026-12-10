"use client";

import React, { useState } from "react";
import { Bike, CheckCircle2, KeyRound, Phone, Plus, Trash2, X } from "lucide-react";
import type { BranchDTO, RiderDTO } from "@/lib/types";

interface RidersTabProps {
  riders: RiderDTO[];
  branches: BranchDTO[];
  selectedBranchId: string;
  isSuperAdmin: boolean;
  onReload: () => Promise<void>;
}

const STATUS_STYLE: Record<RiderDTO["status"], { label: string; cls: string }> = {
  AVAILABLE: {
    label: "Available",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  ON_DELIVERY: {
    label: "On Delivery",
    cls: "bg-purple-50 text-purple-700 border-purple-200",
  },
  OFFLINE: {
    label: "Offline",
    cls: "bg-black/[0.06] text-[#6e6e73] border-black/10",
  },
};

export function RidersTab({
  riders,
  branches,
  selectedBranchId,
  isSuperAdmin,
  onReload,
}: RidersTabProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [password, setPassword] = useState("Rider@123");
  const [branchId, setBranchId] = useState(
    selectedBranchId !== "ALL" ? selectedBranchId : branches[0]?.id || ""
  );
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<RiderDTO | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const handleAddRider = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const targetBranch =
      selectedBranchId !== "ALL" ? selectedBranchId : branchId || branches[0]?.id;
    if (!name.trim() || !phone.trim() || !targetBranch) return;
    setCreating(true);
    try {
      const res = await fetch("/api/v1/admin/riders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: targetBranch,
          name: name.trim(),
          phone: phone.trim(),
          vehicleNumber: vehicleNumber.trim(),
          password: password.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Could not create rider (phone may already exist)");
        return;
      }
      setName("");
      setPhone("");
      setVehicleNumber("");
      setPassword("Rider@123");
      await onReload();
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 4) return;
    const res = await fetch(`/api/v1/admin/riders/${resetTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    if (res.ok) {
      setResetNotice(`✓ App password updated for ${resetTarget.name} (${resetTarget.phone})`);
      setNewPassword("");
    }
  };

  const handleStatusChange = async (rider: RiderDTO, status: RiderDTO["status"]) => {
    await fetch(`/api/v1/admin/riders/${rider.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await onReload();
  };

  const handleDelete = async (rider: RiderDTO) => {
    if (!confirm(`Remove rider "${rider.name}" from ${rider.branchName}?`)) return;
    await fetch(`/api/v1/admin/riders/${rider.id}`, { method: "DELETE" });
    await onReload();
  };

  return (
    <div className="space-y-6">
      {/* Add Rider Form with App Password */}
      <form
        onSubmit={handleAddRider}
        className="rounded-[26px] bg-white border border-black/[0.06] p-6 space-y-4"
      >
        <div>
          <h2 className="text-[17px] font-semibold text-[#1d1d1f]">
            Add Delivery Rider &amp; Mobile App Login
          </h2>
          <p className="text-[12px] text-[#6e6e73]">
            Riders sign into the <strong>DFC Flutter App</strong> using their Mobile Number and the
            Password you create here to view assigned orders &amp; log Cash / Card collection.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          {isSuperAdmin && selectedBranchId === "ALL" ? (
            <select
              value={branchId || branches[0]?.id || ""}
              onChange={(e) => setBranchId(e.target.value)}
              className="rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3 py-2.5 text-[13px]"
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
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rider Full Name"
            className="rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[13px]"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Login Phone (03XX-XXXXXXX)"
            className="rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[13px]"
          />
          <input
            type="text"
            value={vehicleNumber}
            onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
            placeholder="Bike # (e.g. OKR-4412)"
            className="rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] font-mono uppercase"
          />
          <input
            type="text"
            required
            minLength={4}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="App Password"
            className="rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[13px] font-mono"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold px-5 py-2.5 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {creating ? "Adding..." : "Add Rider"}
          </button>
        </div>

        {createError ? (
          <div className="text-[12px] font-medium text-rose-600">{createError}</div>
        ) : null}
      </form>

      {/* Riders Fleet Grid */}
      {riders.length === 0 ? (
        <div className="rounded-[24px] bg-white border border-black/[0.06] p-12 text-center text-[14px] text-[#6e6e73]">
          No riders registered for this branch yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {riders.map((rider) => {
            const st = STATUS_STYLE[rider.status];
            return (
              <div
                key={rider.id}
                className="rounded-[24px] bg-white border border-black/[0.06] p-5 space-y-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#111113] text-white flex items-center justify-center shrink-0">
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-[15px] font-semibold text-[#1d1d1f]">{rider.name}</h3>
                        {rider.branchCode ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[10px] font-bold text-[#1d1d1f]">
                            {rider.branchCode}
                          </span>
                        ) : null}
                      </div>
                      <a
                        href={`tel:${rider.phone}`}
                        className="text-[12px] text-[#d71920] font-semibold inline-flex items-center gap-1 mt-0.5 tabular-nums hover:underline"
                      >
                        <Phone className="w-3 h-3" /> {rider.phone}
                      </a>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${st.cls}`}
                  >
                    {st.label}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[12px] text-[#6e6e73] py-2.5 border-y border-black/[0.05]">
                  <span>Bike: {rider.vehicleNumber || "N/A"}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {rider.completedOrdersCount ?? 0} delivered · {rider.activeOrdersCount ?? 0}{" "}
                    active
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(["AVAILABLE", "ON_DELIVERY", "OFFLINE"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleStatusChange(rider, s)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                          rider.status === s
                            ? "bg-[#111113] text-white"
                            : "bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]"
                        }`}
                      >
                        {STATUS_STYLE[s].label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(rider);
                        setNewPassword("");
                        setResetNotice(null);
                      }}
                      className="p-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[#1d1d1f] cursor-pointer"
                      title="Set / Reset Rider App Password"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rider)}
                      className="p-1.5 rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Remove rider"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reset Rider Password Modal */}
      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="w-full max-w-[420px] bg-white rounded-[28px] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-semibold text-[#1d1d1f]">Rider App Password</h3>
                <p className="text-[12px] text-[#6e6e73]">
                  {resetTarget.name} · Login ID: {resetTarget.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <input
                type="text"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new Rider App password"
                className="w-full rounded-xl border border-black/[0.1] px-3.5 py-2.5 text-[14px] font-mono"
              />
              {resetNotice ? (
                <div className="text-[12px] font-semibold text-emerald-700">{resetNotice}</div>
              ) : null}
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold cursor-pointer"
              >
                Update Rider Password
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
