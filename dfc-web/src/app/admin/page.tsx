"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRightLeft,
  Bell,
  BellOff,
  Bike,
  Building2,
  ChefHat,
  ExternalLink,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  BarChart3,
  Power,
  RefreshCw,
  Settings,
  Smartphone,
  Star,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import {
  formatPKR,
  ORDER_STATUS_META,
  type AddonGroupDTO,
  type BannerDTO,
  type BranchDTO,
  type CouponDTO,
  type DeliveryAreaDTO,
  type OrderDTO,
  type OrderStatus,
  type ProductDTO,
  type RiderDTO,
  type StoreSettingsDTO,
} from "@/lib/types";
import { OrdersTab } from "@/components/admin/OrdersTab";
const MenuTab = dynamic(() => import("@/components/admin/MenuTab").then((m) => m.MenuTab));
const BranchesTab = dynamic(() => import("@/components/admin/BranchesTab").then((m) => m.BranchesTab));
const RidersTab = dynamic(() => import("@/components/admin/RidersTab").then((m) => m.RidersTab));
const ReportsTab = dynamic(() => import("@/components/admin/ReportsTab").then((m) => m.ReportsTab));
const MarketingTab = dynamic(() => import("@/components/admin/MarketingAndSettingsTabs").then((m) => m.MarketingTab));
const SettingsTab = dynamic(() => import("@/components/admin/MarketingAndSettingsTabs").then((m) => m.SettingsTab));

type AdminTab = "overview" | "reports" | "orders" | "branches" | "riders" | "menu" | "marketing" | "settings";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  branchId: string | null;
  branchName: string | null;
}

interface BranchBreakdownRow {
  id: string;
  code: string;
  name: string;
  city: string;
  isOpen: boolean;
  ordersCount: number;
  activeOrdersCount: number;
  revenue: number;
  ridersTotal: number;
  ridersAvailable: number;
}

interface DashboardData {
  scopeBranchId: string | null;
  metrics: {
    totalRevenue: number;
    todayRevenue: number;
    totalOrders: number;
    todayOrdersCount: number;
    activeOrdersCount: number;
    pendingOrdersCount: number;
    avgOrderValue: number;
    avgRating: number;
    ratedOrdersCount: number;
    productCount: number;
    categoryCount: number;
    activeCouponCount: number;
    ridersTotal: number;
    ridersAvailable: number;
    ridersOnDelivery: number;
  };
  statusCounts: Record<string, number>;
  sourceCounts: { WEB: number; FLUTTER_APP: number; ADMIN: number };
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  dailyRevenue: Array<{ label: string; revenue: number; orders: number }>;
  branchBreakdown: BranchBreakdownRow[];
  recentOrders: OrderDTO[];
  storeOpen: boolean;
}

export default function AdminPortalPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("ALL");

  // Login state
  const [email, setEmail] = useState("admin@dfcdepalpur.pk");
  const [password, setPassword] = useState("DFC@2026");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Admin Data
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [branches, setBranches] = useState<BranchDTO[]>([]);
  const [riders, setRiders] = useState<RiderDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<
    Array<{ id: string; name: string; slug: string; description: string; isActive: boolean }>
  >([]);
  const [addonGroups, setAddonGroups] = useState<AddonGroupDTO[]>([]);
  const [coupons, setCoupons] = useState<CouponDTO[]>([]);
  const [banners, setBanners] = useState<BannerDTO[]>([]);
  const [store, setStore] = useState<StoreSettingsDTO | null>(null);
  const [areas, setAreas] = useState<DeliveryAreaDTO[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevPendingRef = useRef<number | null>(null);

  const playOrderChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Ignore audio policy blocks
    }
  }, []);

  const isSuperAdmin = admin?.role === "SUPER_ADMIN";
  const effectiveBranchParam =
    !isSuperAdmin && admin?.branchId
      ? admin.branchId
      : selectedBranchId;

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const bq =
        effectiveBranchParam && effectiveBranchParam !== "ALL"
          ? `?branchId=${encodeURIComponent(effectiveBranchParam)}`
          : "";

      const [dashRes, branchRes, riderRes, ordRes, prodRes, coupRes, setRes] = await Promise.all([
        fetch(`/api/v1/admin/dashboard${bq}`, { cache: "no-store" }),
        fetch("/api/v1/admin/branches", { cache: "no-store" }),
        fetch(`/api/v1/admin/riders${bq}`, { cache: "no-store" }),
        fetch(`/api/v1/admin/orders${bq}`, { cache: "no-store" }),
        fetch(`/api/v1/admin/products${bq}`, { cache: "no-store" }),
        fetch("/api/v1/admin/coupons", { cache: "no-store" }),
        fetch(`/api/v1/admin/settings${bq}`, { cache: "no-store" }),
      ]);

      if (dashRes.status === 401) {
        setAdmin(null);
        return;
      }

      const [dashData, branchData, riderData, ordData, prodData, coupData, setData] =
        await Promise.all([
          dashRes.json(),
          branchRes.json(),
          riderRes.json(),
          ordRes.json(),
          prodRes.json(),
          coupRes.json(),
          setRes.json(),
        ]);

      setDashboard(dashData);
      const nextPending = dashData?.metrics?.pendingOrdersCount ?? 0;
      if (
        soundEnabled &&
        prevPendingRef.current !== null &&
        nextPending > prevPendingRef.current
      ) {
        playOrderChime();
      }
      prevPendingRef.current = nextPending;
      setBranches(branchData.branches || []);
      setRiders(riderData.riders || []);
      setOrders(ordData.orders || []);
      setProducts(prodData.products || []);
      setCategories(prodData.categories || []);
      setAddonGroups(prodData.addonGroups || []);
      setCoupons(coupData.coupons || []);
      setStore(setData.store || null);
      setAreas(setData.deliveryAreas || []);
      setBanners(setData.banners || []);
    } finally {
      setLoadingData(false);
    }
  }, [effectiveBranchParam, soundEnabled, playOrderChime]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/v1/admin/me", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setAdmin(data.admin);
          if (data.admin?.role !== "SUPER_ADMIN" && data.admin?.branchId) {
            setSelectedBranchId(data.admin.branchId);
          }
        }
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, []);

  useEffect(() => {
    prevPendingRef.current = null;
  }, [effectiveBranchParam]);

  useEffect(() => {
    if (!admin) return;
    loadAllAdminData();
    const timer = setInterval(loadAllAdminData, 15000);
    return () => clearInterval(timer);
  }, [admin, loadAllAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/v1/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid credentials");
        return;
      }
      setAdmin(data.admin);
      setSelectedBranchId(
        data.admin?.role !== "SUPER_ADMIN" && data.admin?.branchId
          ? data.admin.branchId
          : "ALL"
      );
    } catch {
      setLoginError("Network error while signing in");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/v1/admin/logout", { method: "POST" });
    setAdmin(null);
    setSelectedBranchId("ALL");
  };

  const handleUpdateOrder = async (
    id: string,
    payload: {
      status?: OrderStatus;
      paymentStatus?: "PAID" | "UNPAID";
      riderId?: string | null;
      riderName?: string;
      riderPhone?: string;
    }
  ) => {
    const res = await fetch(`/api/v1/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await loadAllAdminData();
    }
  };

  const handleToggleBranchOrStoreOpen = async () => {
    if (effectiveBranchParam && effectiveBranchParam !== "ALL") {
      const b = branches.find((br) => br.id === effectiveBranchParam);
      if (!b) return;
      await fetch(`/api/v1/admin/branches/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: !b.isOpen }),
      });
    } else if (store) {
      await fetch("/api/v1/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: !store.isOpen }),
      });
    }
    await loadAllAdminData();
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center">
        <RefreshCw className="w-6 h-6 animate-spin text-[#1d1d1f]" />
      </div>
    );
  }

  // Apple-clean Sign-In Screen
  if (!admin) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px] rounded-[32px] bg-white border border-black/[0.06] shadow-xl p-8 sm:p-10">
          <div className="w-12 h-12 rounded-2xl bg-[#111113] text-white flex items-center justify-center font-bold text-[15px] mb-5">
            DFC
          </div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
            DFC Multi-Branch Admin
          </h1>
          <p className="text-[13px] text-[#6e6e73] mt-1">
            Sign in as Super Admin (All Pakistan) or a specific Branch Manager.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5">
                Admin / Manager Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#111113] focus:bg-white"
              />
            </div>

            {loginError ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[12px] text-rose-700 font-medium">
                {loginError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-full bg-[#111113] hover:bg-[#d71920] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              {loggingIn ? "Signing In..." : "Sign In to Dashboard"}
            </button>
          </form>

          {/* Quick Role Switch Credentials */}
          <div className="mt-6 pt-5 border-t border-black/[0.06] space-y-2 text-[12px] text-[#6e6e73]">
            <div className="font-semibold text-[#1d1d1f]">Quick Demo Accounts (Click to Fill)</div>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { label: "Super Admin (All Branches)", e: "admin@dfcdepalpur.pk", p: "DFC@2026" },
                { label: "Branch 1 Manager (Depalpur Only)", e: "branch1@dfcdepalpur.pk", p: "Branch1@2026" },
                { label: "Branch 2 Manager (Okara Only)", e: "branch2@dfcdepalpur.pk", p: "Branch2@2026" },
              ].map((acc) => (
                <button
                  key={acc.e}
                  type="button"
                  onClick={() => {
                    setEmail(acc.e);
                    setPassword(acc.p);
                  }}
                  className="text-left px-3 py-2 rounded-xl bg-[#f5f5f7] hover:bg-[#e8e8ed] transition-colors cursor-pointer"
                >
                  <div className="font-semibold text-[#1d1d1f]">{acc.label}</div>
                  <div className="text-[11px] font-mono text-[#6e6e73]">
                    {acc.e} · {acc.p}
                  </div>
                </button>
              ))}
            </div>
            <Link
              href="/"
              className="inline-block pt-2 text-[#d71920] font-semibold hover:underline"
            >
              ← Return to Customer Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const maxDailyRev = Math.max(
    1,
    ...(dashboard?.dailyRevenue.map((d) => d.revenue) || [1])
  );

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "reports", label: "Reports", icon: BarChart3 },
    {
      id: "orders",
      label: "Live Orders",
      icon: ChefHat,
      badge: dashboard?.metrics.activeOrdersCount || 0,
    },
    { id: "branches", label: "Branches", icon: Building2, badge: branches.length },
    {
      id: "riders",
      label: "Riders Fleet",
      icon: Bike,
      badge: dashboard?.metrics.ridersAvailable || 0,
    },
    { id: "menu", label: "Menu & Deals", icon: UtensilsCrossed },
    { id: "marketing", label: "Promos & Banners", icon: Megaphone },
    { id: "settings", label: "Brand & Zones", icon: Settings },
  ];

  const activeBranchObj =
    effectiveBranchParam !== "ALL"
      ? branches.find((b) => b.id === effectiveBranchParam) || null
      : null;

  return (
    <div className="min-h-screen bg-[#f5f5f7] flex flex-col lg:flex-row">
      {/* Apple Sidebar */}
      <aside className="no-print lg:w-[258px] bg-white border-b lg:border-b-0 lg:border-r border-black/[0.06] p-4 lg:p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center justify-between lg:justify-start gap-3 pb-4 lg:pb-6 border-b border-black/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#111113] text-white flex items-center justify-center font-bold text-[13px]">
                DFC
              </div>
              <div>
                <div className="font-semibold text-[14px] text-[#1d1d1f]">DFC HQ Portal</div>
                <div className="text-[11px] text-[#6e6e73]">
                  {isSuperAdmin ? "Super Admin · All Branches" : admin.branchName || "Branch Manager"}
                </div>
              </div>
            </div>
            <Link
              href="/"
              className="lg:hidden text-[12px] font-semibold text-[#d71920] inline-flex items-center gap-1"
            >
              Store <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <nav className="mt-4 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#111113] text-white shadow-xs"
                      : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                        active ? "bg-[#d71920] text-white" : "bg-[#f5f5f7] text-[#1d1d1f]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block pt-5 border-t border-black/[0.06] space-y-2">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] font-semibold text-[#1d1d1f]"
          >
            Open Customer Store <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out ({admin.name})
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
        {/* Top Bar with Multi-Branch Switcher */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-[13px] text-[#6e6e73]">
              {activeBranchObj
                ? `Scoped to ${activeBranchObj.code} — ${activeBranchObj.name} (${activeBranchObj.city})`
                : `Nationwide View across ${branches.length} Active Branches · Live Web & Flutter Sync`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Super Admin Branch Scope Selector */}
            {isSuperAdmin ? (
              <div className="inline-flex items-center gap-2 bg-white border border-black/[0.08] rounded-full pl-3.5 pr-2 py-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#d71920]" />
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="bg-transparent text-[12px] font-semibold text-[#1d1d1f] focus:outline-none pr-2 cursor-pointer"
                >
                  <option value="ALL">All Branches ({branches.length})</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} · {b.city}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111113] text-white text-[12px] font-semibold">
                <Lock className="w-3 h-3 text-[#d71920]" />
                Isolated: {admin.branchName}
              </span>
            )}

            {dashboard ? (
              <button
                type="button"
                onClick={handleToggleBranchOrStoreOpen}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-semibold border transition-all cursor-pointer ${
                  dashboard.storeOpen
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {dashboard.storeOpen ? "Accepting Orders" : "Paused"}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-black/[0.08] text-[12px] font-semibold text-[#1d1d1f] hover:bg-[#fbfbfd] cursor-pointer"
              title="Toggle new order sound alert"
            >
              {soundEnabled ? (
                <Bell className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <BellOff className="w-3.5 h-3.5 text-[#86868b]" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? "Sound On" : "Muted"}</span>
            </button>

            <button
              type="button"
              onClick={loadAllAdminData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-black/[0.08] text-[12px] font-semibold text-[#1d1d1f] hover:bg-[#fbfbfd] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
              Sync
            </button>
          </div>
        </div>

        {/* Dedicated Apple "Switch Branch" Bar (Super Admin) */}
        {isSuperAdmin && branches.length > 0 ? (
          <div className="no-print rounded-[22px] bg-white border border-black/[0.06] p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="inline-flex items-center gap-1.5 px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#86868b] shrink-0">
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#d71920]" />
                Switch Branch:
              </span>
              <button
                type="button"
                onClick={() => setSelectedBranchId("ALL")}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                  selectedBranchId === "ALL"
                    ? "bg-[#111113] text-white shadow-xs"
                    : "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]"
                }`}
              >
                All Branches ({branches.length})
              </button>
              {branches.map((b) => {
                const active = selectedBranchId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBranchId(b.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-[#d71920] text-white shadow-xs"
                        : "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? "bg-white" : b.isOpen ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                    {b.code} · {b.city}
                  </button>
                );
              })}
            </div>

            {activeBranchObj ? (
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/?branch=${encodeURIComponent(activeBranchObj.code)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[11px] font-semibold text-[#1d1d1f]"
                >
                  Open {activeBranchObj.city} Store <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Active Branch Isolation Context Banner */}
        {activeBranchObj ? (
          <div className="no-print rounded-2xl bg-[#111113] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[13px]">
              <span className="px-2.5 py-0.5 rounded-full bg-[#d71920] text-white text-[11px] font-bold">
                {activeBranchObj.code}
              </span>
              <span className="font-semibold">{activeBranchObj.name}</span>
              <span className="text-white/60 hidden md:inline">
                — Showing isolated orders, riders, stock, revenue & settings for {activeBranchObj.city}
              </span>
            </div>
            {isSuperAdmin ? (
              <button
                type="button"
                onClick={() => setSelectedBranchId("ALL")}
                className="px-3.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold cursor-pointer"
              >
                ← Back to All Branches
              </button>
            ) : null}
          </div>
        ) : null}

        {/* OVERVIEW TAB */}
        {tab === "overview" && dashboard ? (
          <div className="space-y-6">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                {
                  label: "Today's Revenue",
                  value: formatPKR(dashboard.metrics.todayRevenue),
                  sub: `${dashboard.metrics.todayOrdersCount} orders today`,
                  icon: TrendingUp,
                },
                {
                  label: "Active Kitchen Queue",
                  value: String(dashboard.metrics.activeOrdersCount),
                  sub: `${dashboard.metrics.pendingOrdersCount} pending confirmation`,
                  icon: ChefHat,
                  highlight: dashboard.metrics.pendingOrdersCount > 0,
                },
                {
                  label: "Riders Ready",
                  value: `${dashboard.metrics.ridersAvailable} / ${dashboard.metrics.ridersTotal}`,
                  sub: `${dashboard.metrics.ridersOnDelivery} currently on delivery`,
                  icon: Bike,
                },
                {
                  label: "Total Sales & Rating",
                  value: formatPKR(dashboard.metrics.totalRevenue),
                  sub: `${dashboard.metrics.avgRating} ★ avg · ${dashboard.metrics.totalOrders} orders`,
                  icon: Star,
                },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className={`rounded-[24px] p-5 border ${
                      kpi.highlight
                        ? "bg-[#111113] text-white border-[#111113]"
                        : "bg-white text-[#1d1d1f] border-black/[0.06]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[12px] font-semibold ${
                          kpi.highlight ? "text-white/70" : "text-[#6e6e73]"
                        }`}
                      >
                        {kpi.label}
                      </span>
                      <Icon
                        className={`w-4 h-4 ${kpi.highlight ? "text-[#d71920]" : "text-[#86868b]"}`}
                      />
                    </div>
                    <div className="mt-3 text-[28px] font-semibold tracking-[-0.03em] tabular-nums">
                      {kpi.value}
                    </div>
                    <div
                      className={`mt-1 text-[12px] ${
                        kpi.highlight ? "text-white/65" : "text-[#86868b]"
                      }`}
                    >
                      {kpi.sub}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Multi-Branch Comparison Board (Super Admin) */}
            {dashboard.branchBreakdown.length > 0 ? (
              <div className="rounded-[26px] bg-white border border-black/[0.06] p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#1d1d1f]">
                      Branch-by-Branch Live Operations
                    </h2>
                    <p className="text-[12px] text-[#6e6e73]">
                      Click any branch row to isolate orders, riders, and analytics
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("branches")}
                    className="text-[12px] font-semibold text-[#d71920] hover:underline cursor-pointer"
                  >
                    Manage Branches →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="text-[11px] uppercase tracking-wider text-[#86868b] border-b border-black/[0.06]">
                      <tr>
                        <th className="pb-2.5 pr-4">Branch</th>
                        <th className="pb-2.5 pr-4">Status</th>
                        <th className="pb-2.5 pr-4">Active Queue</th>
                        <th className="pb-2.5 pr-4">Riders Available</th>
                        <th className="pb-2.5 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.05]">
                      {dashboard.branchBreakdown.map((b) => (
                        <tr
                          key={b.id}
                          onClick={() => {
                            if (isSuperAdmin) setSelectedBranchId(b.id);
                          }}
                          className={`hover:bg-[#fbfbfd] ${isSuperAdmin ? "cursor-pointer" : ""}`}
                        >
                          <td className="py-3 pr-4">
                            <span className="px-2 py-0.5 rounded-full bg-[#111113] text-white text-[10px] font-bold mr-2">
                              {b.code}
                            </span>
                            <span className="font-semibold text-[#1d1d1f]">{b.name}</span>
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                b.isOpen
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {b.isOpen ? "Open" : "Closed"}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-semibold tabular-nums">
                            {b.activeOrdersCount} active ({b.ordersCount} total)
                          </td>
                          <td className="py-3 pr-4 tabular-nums">
                            {b.ridersAvailable} / {b.ridersTotal} ready
                          </td>
                          <td className="py-3 text-right font-semibold tabular-nums">
                            {formatPKR(b.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {/* Chart + Top Products */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-[26px] bg-white border border-black/[0.06] p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#1d1d1f]">
                      7-Day Sales Performance
                    </h2>
                    <p className="text-[12px] text-[#6e6e73]">Daily revenue across Web & Flutter App</p>
                  </div>
                  <div className="flex items-center gap-3 text-[12px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1d1d1f]">
                      <Globe className="w-3.5 h-3.5 text-blue-600" /> Web ({dashboard.sourceCounts.WEB})
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1d1d1f]">
                      <Smartphone className="w-3.5 h-3.5 text-[#d71920]" /> App (
                      {dashboard.sourceCounts.FLUTTER_APP})
                    </span>
                  </div>
                </div>

                <div className="h-[190px] flex items-end justify-between gap-3 pt-4">
                  {dashboard.dailyRevenue.map((day) => {
                    const pct = Math.max(8, Math.round((day.revenue / maxDailyRev) * 100));
                    return (
                      <div
                        key={day.label}
                        className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                      >
                        <span className="text-[11px] font-semibold text-[#6e6e73] tabular-nums">
                          {day.revenue > 0 ? `${Math.round(day.revenue / 100) / 10}k` : "0"}
                        </span>
                        <div className="w-full max-w-[44px] flex-1 flex items-end">
                          <div
                            className="w-full rounded-t-xl bg-[#111113] hover:bg-[#d71920] transition-colors"
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#86868b]">{day.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-[26px] bg-white border border-black/[0.06] p-6">
                <h2 className="text-[16px] font-semibold text-[#1d1d1f] mb-4">Top-Selling Items</h2>
                <div className="space-y-3">
                  {dashboard.topProducts.map((tp, idx) => (
                    <div
                      key={tp.name}
                      className="flex items-center justify-between gap-3 py-2 border-b border-black/[0.05] last:border-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#f5f5f7] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#1d1d1f] truncate">
                            {tp.name}
                          </div>
                          <div className="text-[11px] text-[#86868b]">{tp.quantity} sold</div>
                        </div>
                      </div>
                      <span className="text-[13px] font-semibold text-[#1d1d1f] tabular-nums shrink-0">
                        {formatPKR(tp.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Orders Snapshot */}
            <div className="rounded-[26px] bg-white border border-black/[0.06] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-semibold text-[#1d1d1f]">Recent Live Orders</h2>
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="text-[13px] font-semibold text-[#d71920] hover:underline cursor-pointer"
                >
                  Open Kitchen Board →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="text-[11px] uppercase tracking-wider text-[#86868b] border-b border-black/[0.06]">
                    <tr>
                      <th className="pb-2.5 pr-4">Order</th>
                      <th className="pb-2.5 pr-4">Branch</th>
                      <th className="pb-2.5 pr-4">Customer</th>
                      <th className="pb-2.5 pr-4">Rider</th>
                      <th className="pb-2.5 pr-4">Status</th>
                      <th className="pb-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {dashboard.recentOrders.map((o) => {
                      const meta = ORDER_STATUS_META[o.status];
                      return (
                        <tr key={o.id} className="hover:bg-[#fbfbfd]">
                          <td className="py-3 pr-4 font-semibold text-[#1d1d1f]">{o.orderNumber}</td>
                          <td className="py-3 pr-4 text-[12px] font-semibold">
                            {o.branchCode} · {o.branchCity}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-medium text-[#1d1d1f]">{o.customerName}</div>
                            <div className="text-[11px] text-[#86868b]">{o.customerPhone}</div>
                          </td>
                          <td className="py-3 pr-4 text-[12px] text-[#6e6e73]">
                            {o.riderName || "Unassigned"}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${meta.bg} ${meta.color}`}
                            >
                              {meta.shortLabel}
                            </span>
                          </td>
                          <td className="py-3 text-right font-semibold tabular-nums">
                            {formatPKR(o.total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}

        {/* ORDERS TAB */}
        {tab === "orders" ? (
          <OrdersTab
            orders={orders}
            riders={riders}
            onRefresh={loadAllAdminData}
            onUpdateOrder={handleUpdateOrder}
          />
        ) : null}

        {/* BRANCHES TAB */}
        {tab === "branches" ? (
          <BranchesTab
            branches={branches}
            isSuperAdmin={isSuperAdmin}
            activeBranchId={effectiveBranchParam}
            onSwitchBranch={(id) => {
              setSelectedBranchId(id);
              if (id !== "ALL") setTab("overview");
            }}
            onReload={loadAllAdminData}
          />
        ) : null}

        {/* RIDERS FLEET TAB */}
        {tab === "riders" ? (
          <RidersTab
            riders={riders}
            branches={branches}
            selectedBranchId={effectiveBranchParam}
            isSuperAdmin={isSuperAdmin}
            onReload={loadAllAdminData}
          />
        ) : null}

        {/* MENU TAB */}
        {tab === "menu" ? (
          <MenuTab
            products={products}
            categories={categories}
            addonGroups={addonGroups}
            selectedBranchId={effectiveBranchParam}
            onReload={loadAllAdminData}
          />
        ) : null}

        {/* REPORTS TAB */}
        {tab === "reports" ? <ReportsTab branchId={effectiveBranchParam} /> : null}

        {/* MARKETING TAB */}
        {tab === "marketing" ? (
          <MarketingTab coupons={coupons} banners={banners} onReload={loadAllAdminData} />
        ) : null}

        {/* SETTINGS TAB */}
        {tab === "settings" && store ? (
          <SettingsTab
            store={store}
            areas={areas}
            branches={branches}
            selectedBranchId={effectiveBranchParam}
            onReload={loadAllAdminData}
          />
        ) : null}
      </main>
    </div>
  );
}
