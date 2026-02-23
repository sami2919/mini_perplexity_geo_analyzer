"use client";

import { useState, useCallback } from "react";
import * as Progress from "@radix-ui/react-progress";
import * as Separator from "@radix-ui/react-separator";
import { getVisibility } from "@/lib/api";
import type { VisibilityResponse } from "@/lib/types";

function ScoreRing({ value }: { value: number }) {
  const clipped = Math.min(100, Math.max(0, value));
  const color =
    clipped >= 50
      ? "text-emerald-400"
      : clipped >= 20
      ? "text-yellow-400"
      : "text-red-400";

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <span className={`text-5xl font-extrabold tabular-nums ${color}`}>
        {clipped.toFixed(1)}
        <span className="text-2xl font-semibold text-zinc-400">%</span>
      </span>
      <span className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">
        Visibility Score
      </span>
    </div>
  );
}

export default function VisibilityPage() {
  const [brand, setBrand] = useState("");
  const [data, setData] = useState<VisibilityResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = useCallback(async () => {
    const b = brand.trim();
    if (!b || loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getVisibility(b);
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch visibility data"
      );
    } finally {
      setLoading(false);
    }
  }, [brand, loading]);

  return (
    <div className="space-y-8 py-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Brand Visibility
        </h1>
        <p className="text-zinc-400 text-sm max-w-2xl">
          The core GEO metric: how often does a brand or domain appear in
          AI-generated answers? Enter any name or URL fragment to measure its
          presence across logged searches.
        </p>
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
          placeholder="Brand name or domain, e.g. openai.com"
          disabled={loading}
          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition disabled:opacity-50"
        />
        <button
          onClick={handleAnalyze}
          disabled={!brand.trim() || loading}
          className="px-5 py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
        >
          {loading ? "Analyzing…" : "Analyze"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-950/50 border border-red-800/60 rounded-lg px-4 py-3 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Results */}
      {data && !loading && (
        <div className="space-y-6">
          {/* Score card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
                  Query corpus
                </p>
                <p className="text-zinc-300 text-sm">
                  {data.total_searches_analyzed.toLocaleString()} searches
                  analyzed
                </p>
              </div>
              <ScoreRing value={data.mention_rate} />
            </div>

            <div className="space-y-1.5">
              <Progress.Root
                value={data.mention_rate}
                className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-800"
              >
                <Progress.Indicator
                  className="h-full bg-violet-500 transition-all duration-700 ease-out"
                  style={{
                    transform: `translateX(-${100 - data.mention_rate}%)`,
                  }}
                />
              </Progress.Root>
              <p className="text-xs text-zinc-600">
                &ldquo;{data.brand}&rdquo; mentioned in {data.mention_rate}% of
                searches
              </p>
            </div>
          </div>

          <Separator.Root className="bg-zinc-800 h-px" />

          {/* Recent mentions */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-zinc-300">
              Recent mentions
            </h2>

            {data.recent_mentions.length > 0 ? (
              <div className="space-y-3">
                {data.recent_mentions.map((mention, i) => (
                  <div
                    key={i}
                    className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-2 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-zinc-200 leading-snug">
                        {mention.query}
                      </p>
                      <time className="text-xs text-zinc-600 shrink-0 tabular-nums">
                        {new Date(mention.created_at).toLocaleDateString(
                          undefined,
                          { month: "short", day: "numeric", year: "numeric" }
                        )}
                      </time>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed line-clamp-3">
                      {mention.final_answer}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-zinc-600 text-sm">
                No searches mention &ldquo;{data.brand}&rdquo; yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
