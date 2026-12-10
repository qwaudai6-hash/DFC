"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { buildGoogleMapsPinUrl, buildOsmEmbedUrl } from "@/lib/geo";
import { formatPKR, type BranchDTO } from "@/lib/types";

interface AreaModalProps {
  open: boolean;
  onClose: () => void;
  branches: BranchDTO[];
}

export function AreaModal({ open, onClose, branches }: AreaModalProps) {
  const {
    orderType,
    setOrderType,
    selectedBranch,
    setSelectedBranch,
    selectedArea,
    setSelectedArea,
    userLocation,
    setUserLocation,
  } = useCart();

  const [selectedCity, setSelectedCity] = useState<string>("ALL");
  const [areaSearch, setAreaSearch] = useState("");
  const [locating, setLocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [rankedBranches, setRankedBranches] = useState<BranchDTO[] | null>(null);

  const effectiveBranches = rankedBranches || branches;
  const activeBranch =
    effectiveBranches.find((b) => b.id === selectedBranch?.id) || effectiveBranches[0] || null;

  const cities = useMemo(
    () => Array.from(new Set(effectiveBranches.map((b) => b.city))),
    [effectiveBranches]
  );

  // Instant cross-city area search -> selecting any area auto-connects that city's branch!
  const matchedAreasAcrossAllBranches = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{ branch: BranchDTO; area: NonNullable<BranchDTO["deliveryAreas"]>[number] }> = [];
    for (const br of effectiveBranches) {
      for (const area of br.deliveryAreas || []) {
        if (
          area.name.toLowerCase().includes(q) ||
          br.city.toLowerCase().includes(q) ||
          br.name.toLowerCase().includes(q)
        ) {
          matches.push({ branch: br, area });
        }
      }
    }
    return matches.slice(0, 8);
  }, [effectiveBranches, areaSearch]);

  const visibleBranches = useMemo(
    () =>
      selectedCity === "ALL"
        ? effectiveBranches
        : effectiveBranches.filter((b) => b.city === selectedCity),
    [effectiveBranches, selectedCity]
  );

  if (!open) return null;

  const handleAutoDetectGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("GPS geolocation is not supported by this browser.");
      return;
    }

    setLocating(true);
    setGeoStatus("Detecting your live GPS coordinates...");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        try {
          // 1. Find nearest DFC branch from backend using Haversine distance
          const res = await fetch(`/api/v1/branches?lat=${lat}&lng=${lng}`);
          const data = await res.json();
          const list = (data.branches || branches) as BranchDTO[];
          setRankedBranches(list);
          const nearest = data.nearestBranch as BranchDTO | null;

          // 2. Reverse-geocode address gracefully via OpenStreetMap Nominatim
          let readableAddress = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          try {
            const nom = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
              { headers: { Accept: "application/json" } }
            );
            if (nom.ok) {
              const nomData = await nom.json();
              if (nomData?.display_name) {
                readableAddress = nomData.display_name.split(",").slice(0, 3).join(", ");
              }
            }
          } catch {
            // Graceful fallback to coordinates
          }

          if (nearest) {
            setSelectedBranch(nearest);
            setSelectedCity(nearest.city);
            setUserLocation({
              lat,
              lng,
              address: readableAddress,
              distanceKm: nearest.distanceKm,
            });
            setGeoStatus(
              `Auto-matched nearest branch: ${nearest.name} (${nearest.distanceKm ?? 0} km away)`
            );
          }
        } catch {
          setGeoStatus("Location detected, please confirm your branch below.");
          setUserLocation({ lat, lng });
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setGeoStatus(
          err.code === 1
            ? "Location permission denied. Please allow GPS or select your city & branch manually."
            : "Could not detect GPS signal. Select your city & branch manually below."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const mapLat = userLocation?.lat ?? activeBranch?.latitude ?? 30.6736831;
  const mapLng = userLocation?.lng ?? activeBranch?.longitude ?? 73.6487707;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[680px] max-h-[92vh] bg-white rounded-t-[30px] sm:rounded-[30px] shadow-2xl overflow-hidden flex flex-col animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-center justify-between border-b border-black/[0.06] shrink-0">
          <div>
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Choose Branch & Delivery Location
            </h2>
            <p className="text-[12px] text-[#6e6e73] mt-0.5">
              Orders route directly to your selected city branch — zero mismanagement
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center text-[#1d1d1f] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Delivery / Pickup + Auto GPS Row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#f5f5f7] flex-1">
              <button
                type="button"
                onClick={() => setOrderType("DELIVERY")}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                  orderType === "DELIVERY"
                    ? "bg-white text-[#1d1d1f] shadow-xs"
                    : "text-[#6e6e73]"
                }`}
              >
                <Truck className="w-4 h-4 text-[#d71920]" />
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setOrderType("PICKUP")}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                  orderType === "PICKUP"
                    ? "bg-white text-[#1d1d1f] shadow-xs"
                    : "text-[#6e6e73]"
                }`}
              >
                <Store className="w-4 h-4 text-[#d71920]" />
                Self Pickup
              </button>
            </div>

            <button
              type="button"
              onClick={handleAutoDetectGps}
              disabled={locating}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#111113] hover:bg-[#d71920] text-white text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              {locating ? "Locating GPS..." : "Use My Current Location"}
            </button>
          </div>

          {geoStatus ? (
            <div className="rounded-2xl bg-[#f5f5f7] border border-black/[0.06] px-4 py-3 flex items-center justify-between gap-2 text-[12px]">
              <span className="inline-flex items-center gap-2 font-medium text-[#1d1d1f]">
                <Compass className="w-4 h-4 text-[#d71920] shrink-0" />
                {geoStatus}
              </span>
              {userLocation ? (
                <a
                  href={buildGoogleMapsPinUrl(userLocation.lat, userLocation.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#d71920] font-semibold inline-flex items-center gap-1 shrink-0 hover:underline"
                >
                  Map <ExternalLink className="w-3 h-3" />
                </a>
              ) : null}
            </div>
          ) : null}

          {/* Smart Area Search — Auto-connects to the city's nearest branch! */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#86868b] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={areaSearch}
                onChange={(e) => setAreaSearch(e.target.value)}
                placeholder="Type your area or city (e.g. Pakpattan Chowk, Faisalabad Rd, Farid Town)..."
                className="w-full pl-11 pr-9 py-3 rounded-2xl bg-[#f5f5f7] focus:bg-white border border-black/[0.06] focus:border-[#111113] text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none transition-all"
              />
              {areaSearch ? (
                <button
                  type="button"
                  onClick={() => setAreaSearch("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#86868b] hover:text-[#1d1d1f] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>

            {matchedAreasAcrossAllBranches.length > 0 ? (
              <div className="rounded-2xl border border-black/[0.08] bg-white divide-y divide-black/[0.05] overflow-hidden shadow-sm">
                {matchedAreasAcrossAllBranches.map(({ branch, area }) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => {
                      setSelectedBranch(branch);
                      setSelectedArea(area);
                      setSelectedCity(branch.city);
                      setAreaSearch("");
                      onClose();
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#f5f5f7] text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#1d1d1f] truncate">
                        {area.name}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                        Auto-connects to {branch.code} · {branch.name}
                      </div>
                    </div>
                    <span className="text-[12px] font-semibold text-[#6e6e73] tabular-nums shrink-0">
                      {formatPKR(area.deliveryFee)} · {area.estimatedMins}m
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Interactive Live Map Preview */}
          <div className="rounded-2xl overflow-hidden border border-black/[0.08] bg-[#f5f5f7] relative">
            <iframe
              title="DFC Location Map"
              src={buildOsmEmbedUrl(mapLat, mapLng)}
              className="w-full h-[170px] border-0"
              loading="lazy"
            />
            <div className="px-3.5 py-2 bg-white/95 border-t border-black/[0.06] flex items-center justify-between text-[11px] text-[#6e6e73]">
              <span className="truncate">
                {userLocation
                  ? `GPS Pin: ${userLocation.address || `${mapLat.toFixed(4)}, ${mapLng.toFixed(4)}`}`
                  : `Branch Map: ${activeBranch?.address || ""}`}
              </span>
              <a
                href={buildGoogleMapsPinUrl(mapLat, mapLng)}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#1d1d1f] hover:text-[#d71920] inline-flex items-center gap-1 shrink-0 ml-2"
              >
                Google Maps <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Step 1: City Pills + Branch Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                1. Select City & Branch ({effectiveBranches.length} Active Branches)
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCity("ALL")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                    selectedCity === "ALL"
                      ? "bg-[#111113] text-white"
                      : "bg-[#f5f5f7] text-[#6e6e73]"
                  }`}
                >
                  All Cities
                </button>
                {cities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      selectedCity === city
                        ? "bg-[#111113] text-white"
                        : "bg-[#f5f5f7] text-[#6e6e73]"
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visibleBranches.map((branch) => {
                const isSelected = activeBranch?.id === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setSelectedBranch(branch)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#111113] bg-[#f5f5f7]"
                        : "border-black/[0.07] hover:border-black/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#111113] text-white text-[10px] font-bold">
                          {branch.code}
                        </span>
                        <span className="text-[11px] font-semibold text-[#6e6e73]">
                          {branch.city}
                        </span>
                        {branch.distanceKm !== undefined ? (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            · {branch.distanceKm} km
                          </span>
                        ) : null}
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected ? "bg-[#111113] text-white" : "border border-black/20"
                        }`}
                      >
                        {isSelected ? <Check className="w-2.5 h-2.5" /> : null}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[14px] font-semibold text-[#1d1d1f] leading-snug">
                      {branch.name}
                    </div>
                    <div className="mt-1 text-[11px] text-[#6e6e73] line-clamp-1">
                      {branch.address}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span
                        className={
                          branch.isOpen
                            ? "text-emerald-700 font-semibold"
                            : "text-rose-600 font-semibold"
                        }
                      >
                        {branch.isOpen ? "● Open Now" : "● Closed"}
                      </span>
                      <span className="text-[#86868b]">~{branch.deliveryTimeMins} mins</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Branch-Specific Delivery Area OR Pickup Info */}
          {orderType === "PICKUP" && activeBranch ? (
            <div className="rounded-2xl bg-[#f5f5f7] p-4 border border-black/[0.05] flex items-start gap-3">
              <Building2 className="w-5 h-5 text-[#d71920] shrink-0 mt-0.5" />
              <div className="text-[13px]">
                <div className="font-semibold text-[#1d1d1f]">
                  Counter Pickup — {activeBranch.name} ({activeBranch.code})
                </div>
                <p className="text-[#6e6e73] mt-0.5">{activeBranch.address}</p>
                <div className="mt-2 flex gap-2 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#1d1d1f]">
                    <Clock className="w-3 h-3 text-emerald-600" /> Ready in ~20 mins
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Rs. 0 Delivery Fee
                  </span>
                </div>
              </div>
            </div>
          ) : activeBranch?.deliveryAreas && activeBranch.deliveryAreas.length > 0 ? (
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#6e6e73] mb-2.5">
                2. Select Your Area in {activeBranch.city}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeBranch.deliveryAreas.map((area) => {
                  const isSelected = selectedArea?.id === area.id;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => {
                        setSelectedArea(area);
                        onClose();
                      }}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#111113] bg-[#f5f5f7]"
                          : "border-black/[0.06] hover:border-black/15"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#1d1d1f] truncate inline-flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-[#d71920] shrink-0" />
                          {area.name}
                        </div>
                        <div className="text-[11px] text-[#6e6e73] tabular-nums pl-4">
                          {formatPKR(area.deliveryFee)} · ~{area.estimatedMins} mins
                        </div>
                      </div>
                      {isSelected ? <Check className="w-4 h-4 text-[#111113] shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-black/[0.06] bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[14px] font-semibold transition-colors cursor-pointer"
          >
            Confirm {activeBranch ? `${activeBranch.name} (${activeBranch.city})` : "Location"}
          </button>
        </div>
      </div>
    </div>
  );
}
