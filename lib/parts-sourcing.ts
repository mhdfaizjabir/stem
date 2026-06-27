import "server-only";

import type {
  ComponentSourcingResult,
  PartsOffer,
  PartsSearchResponse,
  PricedComponent,
} from "@/lib/types";
import { totalCost } from "@/lib/pricing";

export type SearchProvider = "brave" | "serper" | "tavily";

interface SearchHit {
  title: string;
  url: string;
  snippet: string;
  sourceName: string;
}

interface CacheEntry {
  expiresAt: number;
  response: PartsSearchResponse;
}

export interface PartsSourcingOptions {
  provider?: SearchProvider | "none";
  apiKey?: string;
  ttlMs?: number;
  now?: () => number;
  fetcher?: typeof fetch;
}

const DEFAULT_TTL_MS = 45 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

export function getSearchConfig(options?: PartsSourcingOptions) {
  const rawProvider = (
    options?.provider ??
    process.env.SEARCH_PROVIDER ??
    "none"
  ).toLowerCase();
  const provider: SearchProvider | "none" = isSearchProvider(rawProvider)
    ? rawProvider
    : "none";
  const apiKey = options?.apiKey ?? process.env.SEARCH_API_KEY ?? "";
  return {
    provider,
    apiKey,
    configured: provider !== "none" && Boolean(apiKey),
  };
}

export function clearPartsSourcingCache() {
  cache.clear();
}

export async function searchQatarParts(
  bom: PricedComponent[],
  options: PartsSourcingOptions = {},
): Promise<PartsSearchResponse> {
  const now = options.now?.() ?? Date.now();
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const { provider, apiKey, configured } = getSearchConfig(options);
  const estimateTotalQar = totalCost(bom);
  const cacheKey = `${provider}:${bom
    .map((b) => `${b.componentId}:${b.quantity}:${b.name}`)
    .join("|")}`;

  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return {
      ...cached.response,
      provenance:
        cached.response.provenance === "live Qatar price"
          ? "cached"
          : cached.response.provenance,
      results: cached.response.results.map((r) =>
        r.status === "live" ? { ...r, status: "cached", label: "Cached Qatar price" } : r,
      ),
      note: `${cached.response.note} (served from short TTL cache)`,
    };
  }

  if (!configured) {
    const response = fallbackResponse(
      bom,
      provider,
      false,
      now,
      ttlMs,
      estimateTotalQar,
      "No search provider is configured. Showing demo catalog estimates only.",
    );
    cache.set(cacheKey, { expiresAt: now + ttlMs, response });
    return response;
  }

  if (provider === "none") {
    const response = fallbackResponse(
      bom,
      provider,
      false,
      now,
      ttlMs,
      estimateTotalQar,
      "No search provider is configured. Showing demo catalog estimates only.",
    );
    cache.set(cacheKey, { expiresAt: now + ttlMs, response });
    return response;
  }

  const results: ComponentSourcingResult[] = [];
  const fetcher = options.fetcher ?? fetch;
  for (const item of bom) {
    const query = controlledQuery(item.name);
    const hits = await providerSearch(provider, apiKey, query, fetcher).catch(
      () => [],
    );
    const offers = hits
      .map((hit) => hitToOffer(item.name, provider, hit, now))
      .filter((offer): offer is PartsOffer => Boolean(offer))
      .slice(0, 3);

    if (offers.length > 0) {
      results.push({
        componentId: item.componentId,
        name: item.name,
        quantity: item.quantity,
        estimateUnitPriceQar: item.unitPriceQar,
        substitutes: item.substitutes,
        offers,
        status: "live",
        label: "Live Qatar price",
        checkedAt: now,
      });
    } else {
      results.push({
        componentId: item.componentId,
        name: item.name,
        quantity: item.quantity,
        estimateUnitPriceQar: item.unitPriceQar,
        substitutes: item.substitutes,
        offers: [],
        status: "no-verified-offer",
        label: "No verified local offer found",
        checkedAt: now,
      });
    }
  }

  const allPriced = results.every((r) => r.offers[0]?.priceQar != null);
  const response: PartsSearchResponse = {
    provider,
    configured: true,
    checkedAt: now,
    ttlMs,
    results,
    liveTotalQar: allPriced
      ? results.reduce((sum, r) => sum + r.offers[0].priceQar * r.quantity, 0)
      : null,
    estimateTotalQar,
    provenance: allPriced ? "live Qatar price" : "demo-catalog",
    note: allPriced
      ? "All components had explicit QAR prices from live search results."
      : "Some components did not have verified QAR prices; keep the total labelled as an estimate.",
  };
  cache.set(cacheKey, { expiresAt: now + ttlMs, response });
  return response;
}

export function extractQarPrice(text: string): number | null {
  const normalized = text.replace(/,/g, "");
  const patterns = [
    /(?:QAR|QR|ر\.ق)\s*([0-9]+(?:\.[0-9]+)?)/i,
    /([0-9]+(?:\.[0-9]+)?)\s*(?:QAR|QR|ر\.ق)/i,
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) return Number(match[1]);
  }
  return null;
}

function fallbackResponse(
  bom: PricedComponent[],
  provider: SearchProvider | "none",
  configured: boolean,
  now: number,
  ttlMs: number,
  estimateTotalQar: number,
  note: string,
): PartsSearchResponse {
  return {
    provider,
    configured,
    checkedAt: now,
    ttlMs,
    results: bom.map((item) => ({
      componentId: item.componentId,
      name: item.name,
      quantity: item.quantity,
      estimateUnitPriceQar: item.unitPriceQar,
      substitutes: item.substitutes,
      offers: [],
      status: configured ? "provider-unavailable" : "fallback",
      label: "Demo catalog estimate",
      checkedAt: now,
    })),
    liveTotalQar: null,
    estimateTotalQar,
    provenance: "demo-catalog",
    note,
  };
}

function controlledQuery(name: string): string {
  const cleaned = name.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  return `${cleaned} Qatar QAR price`;
}

function hitToOffer(
  componentName: string,
  provider: SearchProvider,
  hit: SearchHit,
  fetchedAt: number,
): PartsOffer | null {
  const combined = `${hit.title} ${hit.snippet}`;
  const price = extractQarPrice(combined);
  if (price == null) return null;
  return {
    canonicalComponentName: componentName,
    retailer: hit.sourceName || hostname(hit.url),
    productTitle: hit.title,
    priceQar: price,
    productUrl: hit.url,
    availability: availabilityText(combined),
    fetchedAt,
    sourceProvider: provider,
    confidence: /qatar|doha|qar|qr/i.test(combined) ? "high" : "medium",
    provenance: "live Qatar price",
  };
}

async function providerSearch(
  provider: SearchProvider,
  apiKey: string,
  query: string,
  fetcher: typeof fetch,
): Promise<SearchHit[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    if (provider === "brave") {
      const url = new URL("https://api.search.brave.com/res/v1/web/search");
      url.searchParams.set("q", query);
      url.searchParams.set("country", "qa");
      url.searchParams.set("count", "5");
      const res = await fetcher(url, {
        headers: { "X-Subscription-Token": apiKey, Accept: "application/json" },
        signal: controller.signal,
      });
      const data = await res.json();
      return (data.web?.results ?? []).map((r: Record<string, unknown>) => ({
        title: r.title ?? "",
        url: r.url ?? "",
        snippet: r.description ?? "",
        sourceName:
          typeof r.profile === "object" &&
          r.profile !== null &&
          "name" in r.profile
            ? String((r.profile as { name?: unknown }).name ?? "")
            : hostname(String(r.url ?? "")),
      }));
    }

    if (provider === "serper") {
      const res = await fetcher("https://google.serper.dev/search", {
        method: "POST",
        headers: { "X-API-KEY": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ q: query, gl: "qa", num: 5 }),
        signal: controller.signal,
      });
      const data = await res.json();
      return (data.organic ?? []).map((r: Record<string, string>) => ({
        title: r.title ?? "",
        url: r.link ?? "",
        snippet: r.snippet ?? "",
        sourceName: hostname(r.link ?? ""),
      }));
    }

    const res = await fetcher("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: 5,
        search_depth: "basic",
      }),
      signal: controller.signal,
    });
    const data = await res.json();
    return (data.results ?? []).map((r: Record<string, string>) => ({
      title: r.title ?? "",
      url: r.url ?? "",
      snippet: r.content ?? "",
      sourceName: hostname(r.url ?? ""),
    }));
  } finally {
    clearTimeout(timeout);
  }
}

function availabilityText(text: string): string | null {
  if (/in stock/i.test(text)) return "In stock";
  if (/out of stock/i.test(text)) return "Out of stock";
  if (/available/i.test(text)) return "Available";
  return null;
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Search result";
  }
}

function isSearchProvider(value: string): value is SearchProvider {
  return value === "brave" || value === "serper" || value === "tavily";
}
