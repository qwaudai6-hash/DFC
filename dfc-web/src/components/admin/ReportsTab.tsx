"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { formatPKR } from "@/lib/types";

interface ReportData {
  days: number;
  summary: {
    orders: number;
    cancelled: number;
    revenue: number;
    avgOrderValue: number;
    avgRating: number | null;
    uniqueCustomers: number;
    repeatCustomers: number;
  };
  daily: Array<{ label: string; revenue: number; orders: number }>;
  hourly: Array<{ hour: number; orders: number }>;
  collected: Record<string, number>;
  topItems: Array<{ name: string; quantity: number; revenue: number }>;
  branches: Array<{
    branchId: string;
    name: string;
    city: string;
    orders: number;
    revenue: number;
    delivered: number;
    cash: number;
    card: number;
    digital: number;
  }>;
  riders: Array<{ name: string; deliveries: number; collected: number; avgRating: number | null }>;
}

export function ReportsTab({ branchId }: { branchId: string }) {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ days: String(days) });
      if (branchId && branchId !== "ALL") qs.set("branchId", branchId);
      const res = await fetch(`/api/v1/admin/reports?${qs}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [days, branchId]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Date", "Orders", "Revenue"],
      ...data.daily.map((d) => [d.label, d.orders, d.revenue]),
      [],
      ["Branch", "City", "Orders", "Revenue", "Delivered", "Cash", "Card", "Digital"],
      ...data.branches.map((b) => [b.name, b.city, b.orders, b.revenue, b.delivered, b.cash, b.card, b.digital]),
      [],
      ["Rider", "Deliveries", "Collected", "Avg Rating"],
      ...data.riders.map((r) => [r.name, r.deliveries, r.collected, r.avgRating ?? ""]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `dfc-report-${days}d.csv`;
    a.click();
  };

  const maxRev = Math.max(1, ...(data?.daily.map((d) => d.revenue) || [1]));
  const maxHour = Math.max(1, ...(data?.hourly.map((h) => h.orders) || [1]));
  const maxItem = Math.max(1, ...(data?.topItems.map((i) => i.quantity) || [1]));

  const card = "bg-white rounded-3xl border border-black/[0.06] p-5";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#1d1d1f]">Reports &amp; Analytics</h2>
          <p className="text-[13px] text-[#6e6e73]">Sales, settlements, riders and peak hours</p>
        </div>
        <div className="flex items-center gap-2">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer ${
                days === d ? "bg-[#111113] text-white" : "bg-[#f5f5f7] text-[#1d1d1f]"
              }`}
            >
              {d} days
            </button>
          ))}
          <button type="button" onClick={load} className="p-2 rounded-full bg-[#f5f5f7] cursor-pointer" aria-label="Refresh">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!data}
            className="px-3.5 py-1.5 rounded-full bg-[#d71920] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {error ? <div className="p-3 rounded-2xl bg-red-50 text-red-600 text-sm">{error}</div> : null}

      {data ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ["Revenue", formatPKR(data.summary.revenue)],
              ["Orders", `${data.summary.orders} (${data.summary.cancelled} cancelled)`],
              ["Avg Order", formatPKR(data.summary.avgOrderValue)],
              ["Repeat Customers", `${data.summary.repeatCustomers} / ${data.summary.uniqueCustomers}`],
            ].map(([l, v]) => (
              <div key={l} className={card}>
                <div className="text-[11.5px] font-semibold text-[#6e6e73] uppercase tracking-wide">{l}</div>
                <div className="text-[20px] font-bold text-[#1d1d1f] mt-1">{v}</div>
              </div>
            ))}
          </div>

          <div className={card}>
            <div className="font-semibold text-[15px] mb-4">Daily Revenue</div>
            <div className="flex items-end gap-1.5 h-44">
              {data.daily.map((d) => (
                <div key={d.label} className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0" title={`${d.label}: ${formatPKR(d.revenue)} · ${d.orders} orders`}>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-[#d71920] to-[#ff6b6f] transition-all" style={{ height: `${(d.revenue / maxRev) * 100}%`, minHeight: d.revenue ? 4 : 1 }} />
                  <div className="text-[9.5px] text-[#86868b] truncate w-full text-center">{d.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className={card}>
              <div className="font-semibold text-[15px] mb-3">Payments Collected</div>
              {Object.entries(data.collected).map(([k, v]) => (
                <div key={k} className="flex justify-between py-1.5 text-[13.5px] border-b border-black/[0.04] last:border-0">
                  <span className="text-[#6e6e73]">{k === "CARD" ? "Credit / Debit Card" : k === "CASH" ? "Cash" : k === "JAZZCASH" ? "JazzCash" : "EasyPaisa"}</span>
                  <span className="font-semibold">{formatPKR(v)}</span>
                </div>
              ))}
            </div>
            <div className={card}>
              <div className="font-semibold text-[15px] mb-3">Top Selling Items</div>
              {data.topItems.map((i) => (
                <div key={i.name} className="mb-2">
                  <div className="flex justify-between text-[12.5px]">
                    <span className="truncate pr-2">{i.name}</span>
                    <span className="font-semibold">{i.quantity}×</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#f5f5f7] mt-1">
                    <div className="h-full rounded-full bg-[#111113]" style={{ width: `${(i.quantity / maxItem) * 100}%` }} />
                  </div>
                </div>
              ))}
              {data.topItems.length === 0 ? <div className="text-sm text-[#86868b]">No sales in this period.</div> : null}
            </div>
          </div>

          <div className={card}>
            <div className="font-semibold text-[15px] mb-3">Peak Hours</div>
            <div className="flex items-end gap-[3px] h-24">
              {data.hourly.map((h) => (
                <div key={h.hour} className="flex-1 flex flex-col justify-end h-full" title={`${h.hour}:00 — ${h.orders} orders`}>
                  <div className="w-full rounded-t bg-[#111113]/80" style={{ height: `${(h.orders / maxHour) * 100}%`, minHeight: h.orders ? 3 : 0 }} />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-[#86868b] mt-1">
              <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
            </div>
          </div>

          <div className={`${card} overflow-x-auto`}>
            <div className="font-semibold text-[15px] mb-3">Branch Settlement</div>
            <table className="w-full text-[13px] min-w-[560px]">
              <thead>
                <tr className="text-left text-[#86868b] text-[11.5px] uppercase">
                  <th className="pb-2">Branch</th><th>Orders</th><th>Revenue</th><th>Cash</th><th>Card</th><th>Digital</th>
                </tr>
              </thead>
              <tbody>
                {data.branches.map((b) => (
                  <tr key={b.branchId} className="border-t border-black/[0.05]">
                    <td className="py-2 font-semibold">{b.city}</td>
                    <td>{b.orders}</td><td>{formatPKR(b.revenue)}</td>
                    <td>{formatPKR(b.cash)}</td><td>{formatPKR(b.card)}</td><td>{formatPKR(b.digital)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`${card} overflow-x-auto`}>
            <div className="font-semibold text-[15px] mb-3">Rider Performance</div>
            <table className="w-full text-[13px] min-w-[420px]">
              <thead>
                <tr className="text-left text-[#86868b] text-[11.5px] uppercase">
                  <th className="pb-2">Rider</th><th>Deliveries</th><th>Collected</th><th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {data.riders.map((r) => (
                  <tr key={r.name} className="border-t border-black/[0.05]">
                    <td className="py-2 font-semibold">{r.name}</td>
                    <td>{r.deliveries}</td><td>{formatPKR(r.collected)}</td><td>{r.avgRating ? `★ ${r.avgRating}` : "—"}</td>
                  </tr>
                ))}
                {data.riders.length === 0 ? (
                  <tr><td colSpan={4} className="py-3 text-[#86868b]">No completed deliveries in this period.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
