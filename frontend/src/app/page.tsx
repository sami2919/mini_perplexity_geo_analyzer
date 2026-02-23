"use client";

import { useState, useRef, useCallback } from "react";
import * as Separator from "@radix-ui/react-separator";
import * as Tooltip from "@radix-ui/react-tooltip";
import { search } from "@/lib/api";
import type { SearchResponse, SourceResult } from "@/lib/types";

// ─── Cited badge ──────────────────────────────────────────────────────────────

function CitedBadge({ cited }: { cited: boolean }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border",
        cited
          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
          : "bg-zinc-800 text-zinc-500 border-zinc-700",
      ].join(" ")}
    >
      <span
        className={[
          "w-1.5 h-1.5 rounded-full",
          cited ? "bg-emerald-400" : "bg-zinc-600",
        ].join(" ")}
      />
      {cited ? "Cited" : "Not cited"}
    </span>
  );
}

// ─── Source card ─────────────────────────────────────────────────────────────

function SourceCard({
  source,
  index,
}: {
  source: SourceResult;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const scorePercent = (source.similarity_score * 100).toFixed(1);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-3 hover:border-zinc-700 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-zinc-200 leading-snug">
            {source.title ?? `Source ${index + 1}`}
          </p>
          {source.url ? (
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-violet-400 hover:text-violet-300 hover:underline truncate block max-w-xs"
            >
              {source.url}
            </a>
          ) : (
            <span className="text-xs text-zinc-600 italic">
              doc_id: {source.doc_id || "—"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Tooltip.Provider delayDuration={300}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <span className="text-xs font-mono text-zinc-500 cursor-default tabular-nums">
                  {scorePercent}%
                </span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="top"
                  className="bg-zinc-800 text-zinc-200 text-xs px-2 py-1 rounded shadow-lg border border-zinc-700"
                  sideOffset={4}
                >
                  Similarity score
                  <Tooltip.Arrow className="fill-zinc-800" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </Tooltip.Provider>
          <CitedBadge cited={source.cited} />
        </div>
      </div>

      <button
        onClick={() => setExpanded((v) => !v)}
        className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
      >
        {expanded ? "▲ Collapse" : "▼ Show excerpt"}
      </button>

      {expanded && (
        <p className="text-sm text-zinc-400 leading-relaxed border-t border-zinc-800 pt-3 whitespace-pre-wrap">
          {source.text}
        </p>
      )}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const data = await search(q);
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }, [query, loading]);

  const citedCount = response?.results.filter((r) => r.cited).length ?? 0;

  return (
    <div className="space-y-8 py-8">
      {/* Hero */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          AI Search <span className="text-violet-400">with full transparency</span>
        </h1>
        <p className="text-zinc-400 text-sm sm:text-base max-w-xl mx-auto">
          Ask anything — see exactly which sources the model retrieves, their
          similarity scores, and whether they were cited in the answer.
        </p>
      </div>

      {/* Search bar */}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Ask a question…"
          disabled={loading}
          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition disabled:opacity-50"
        />
        <button
          onClick={handleSearch}
          disabled={!query.trim() || loading}
          className="px-5 py-3 bg-violet-600 hover:bg-violet-500 active:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg
                className="animate-spin h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              Searching
            </span>
          ) : (
            "Search"
          )}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-950/50 border border-red-800/60 rounded-lg px-4 py-3 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="h-4 bg-zinc-800 rounded w-3/4" />
          <div className="h-4 bg-zinc-800 rounded w-1/2" />
          <div className="h-4 bg-zinc-800 rounded w-5/6" />
          <div className="h-4 bg-zinc-800 rounded w-2/3" />
        </div>
      )}

      {/* Results */}
      {response && !loading && (
        <div className="space-y-6">
          {/* Answer */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-violet-400">
              Answer
            </p>
            <p className="text-zinc-100 leading-relaxed text-base">
              {response.final_answer}
            </p>
          </div>

          <Separator.Root className="bg-zinc-800 h-px" />

          {/* Sources */}
          {response.results.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-semibold text-zinc-300">Sources</h2>
                <span className="text-xs text-zinc-600">
                  {citedCount} of {response.results.length} cited in answer
                </span>
              </div>
              <div className="grid gap-3">
                {response.results.map((source, i) => (
                  <SourceCard key={source.chunk_id || i} source={source} index={i} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
