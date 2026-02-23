"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import * as Separator from "@radix-ui/react-separator";
import { getAnalytics } from "@/lib/api";
import type { AnalyticsResponse } from "@/lib/types";

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-1">
      <p className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">
        {label}
      </p>
      <p className="text-2xl font-bold text-zinc-100 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-zinc-600">{sub}</p>}
    </div>
  );
}

// ─── Custom tooltip ───────────────────────────────────────────────────────────

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 shadow-lg">
      <p className="text-zinc-400">{label}</p>
      <p className="font-semibold">{payload[0].value} searches</p>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAnalytics()
      .then(setData)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load analytics")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 py-8 animate-pulse">
        <div className="h-7 bg-zinc-800 rounded w-1/4 mb-6" />
        <div className="grid grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 bg-zinc-800 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-zinc-800 rounded-xl mt-4" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8">
        <div className="bg-red-950/50 border border-red-800/60 rounded-lg px-4 py-3 text-red-300 text-sm">
          {error}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const totalSearches = data.searches_by_day.reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-8 py-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Analytics
        </h1>
        <p className="text-zinc-400 text-sm">
          Search volume and query patterns across all logged searches.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Searches"
          value={totalSearches.toLocaleString()}
        />
        <StatCard
          label="Avg Sources / Search"
          value={data.avg_results_per_search.toFixed(1)}
          sub="retrieved chunks per query"
        />
        <StatCard
          label="Unique Queries"
          value={data.top_queries.length.toLocaleString()}
          sub="in top-10 leaderboard"
        />
      </div>

      <Separator.Root className="bg-zinc-800 h-px" />

      {/* Searches per day */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-300">
          Searches per Day
        </h2>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          {data.searches_by_day.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={data.searches_by_day}
                barSize={18}
                margin={{ top: 4, right: 4, bottom: 0, left: -10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#ffffff08" }} />
                <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-zinc-600 text-sm">
              No data yet — run some searches first.
            </div>
          )}
        </div>
      </div>

      <Separator.Root className="bg-zinc-800 h-px" />

      {/* Top queries */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-300">Top Queries</h2>

        {data.top_queries.length > 0 ? (
          <div className="space-y-1.5">
            {data.top_queries.map((q, i) => {
              const maxCount = data.top_queries[0].count;
              const barWidth = Math.round((q.count / maxCount) * 100);
              return (
                <div
                  key={i}
                  className="relative flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 overflow-hidden group hover:border-zinc-700 transition-colors"
                >
                  {/* Background bar */}
                  <div
                    className="absolute inset-0 bg-violet-600/5 transition-all duration-500"
                    style={{ width: `${barWidth}%` }}
                  />
                  <span className="relative text-xs text-zinc-600 font-mono w-5 text-right shrink-0">
                    {i + 1}
                  </span>
                  <p className="relative flex-1 text-sm text-zinc-200 truncate">
                    {q.query}
                  </p>
                  <span className="relative text-xs text-zinc-500 font-mono tabular-nums shrink-0">
                    {q.count}×
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-zinc-600 text-sm">
            No queries logged yet.
          </div>
        )}
      </div>
    </div>
  );
}
