import type { PoolsResponse, ChainInfo, SymbolInfo, Filters } from "../types";

const BASE_URL = "/api";

export async function fetchPools(filters: Filters): Promise<PoolsResponse> {
  const params = new URLSearchParams();
  if (filters.chain) params.set("chain", filters.chain);
  const symbols = filters.symbols.map((symbol) => symbol.trim()).filter(Boolean);
  if (symbols.length > 0) params.set("symbols", symbols.join(","));
  if (filters.assetClass === "stable") params.set("stablecoin", "true");
  if (filters.assetClass === "other") params.set("stablecoin", "false");
  if (filters.kind === "campaign") params.set("campaign", "true");
  else if (filters.kind) params.set("kind", filters.kind);
  params.set("sort", filters.sortBy);
  params.set("order", filters.order);
  params.set("limit", String(filters.limit));
  if (filters.minTvl > 0) params.set("minTvl", String(filters.minTvl));

  const res = await fetch(`${BASE_URL}/pools?${params}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function fetchChains(): Promise<ChainInfo[]> {
  const res = await fetch(`${BASE_URL}/chains`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return data.data;
}

export async function fetchSymbols(): Promise<SymbolInfo[]> {
  const res = await fetch(`${BASE_URL}/symbols`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return data.data;
}
