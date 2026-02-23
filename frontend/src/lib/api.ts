import type {
  SearchResponse,
  VisibilityResponse,
  AnalyticsResponse,
} from "./types";

// In docker-compose the Next.js app proxies /api/* → backend via next.config.ts rewrites.
// In local dev set NEXT_PUBLIC_API_URL=http://localhost:8000 in .env.local.
const API_BASE =
  typeof window !== "undefined"
    ? "/api" // browser: go through Next.js rewrite proxy
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"); // SSR / build

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText);
    throw new Error(`API error ${res.status}: ${detail}`);
  }
  return res.json() as Promise<T>;
}

export async function search(
  query: string,
  k = 5
): Promise<SearchResponse> {
  return apiFetch<SearchResponse>("/search", {
    method: "POST",
    body: JSON.stringify({ query, k }),
  });
}

export async function getVisibility(brand: string): Promise<VisibilityResponse> {
  return apiFetch<VisibilityResponse>(
    `/visibility/${encodeURIComponent(brand)}`
  );
}

export async function getAnalytics(): Promise<AnalyticsResponse> {
  return apiFetch<AnalyticsResponse>("/analytics");
}
