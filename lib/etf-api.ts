import { unstable_cache } from "next/cache";
import type { EtfProfile, Holding, SectorAllocation } from "./types";

const ALPHA_VANTAGE_URL = "https://www.alphavantage.co/query";

// Alpha Vantage's free tier throttles to 1 request/second. This spacing is
// enforced globally around real outbound requests only (see `throttled`
// below) - cache hits never wait, and two uncached lookups stay at least
// this far apart. Mirrors the Python CLI's original time.sleep(1.2).
const MIN_REQUEST_SPACING_MS = 1200;

// ETF profile data doesn't change intraday, so each ticker is cached for a
// day - repeated or overlapping searches (VOO vs QQQ, then VOO vs VTI)
// don't re-hit Alpha Vantage for a ticker already fetched recently.
const CACHE_SECONDS = 60 * 60 * 24;

// Shown to visitors as written, so they stay plain and say what to do next.
const BUSY_MESSAGE =
  "We're getting a lot of requests right now. Please try again in a minute.";
const DAILY_LIMIT_MESSAGE =
  "We've reached today's limit for looking up new funds. Please try again tomorrow.";
const UNAVAILABLE_MESSAGE =
  "We couldn't get the fund data just now. Please try again in a minute.";
const noDataMessage = (ticker: string) =>
  `We don't have data for ${ticker} right now. Check the spelling, or try another ETF.`;

interface AlphaVantageHolding {
  symbol: string;
  description: string;
  weight: string;
}

interface AlphaVantageSector {
  sector: string;
  weight: string;
}

interface AlphaVantageEtfProfileResponse {
  holdings?: AlphaVantageHolding[];
  sectors?: AlphaVantageSector[];
  // Alpha Vantage doesn't use HTTP error codes for API-level problems - a
  // rate-limited or malformed request still comes back as 200 OK, with one
  // of these fields instead of holdings/sectors.
  Note?: string;
  Information?: string;
  "Error Message"?: string;
}

export type EtfApiErrorKind =
  | "rate_limited"
  | "invalid_ticker"
  | "upstream_error"
  | "config_error";

export class EtfApiError extends Error {
  readonly kind: EtfApiErrorKind;
  readonly ticker: string;

  constructor(kind: EtfApiErrorKind, ticker: string, message: string) {
    super(message);
    this.name = "EtfApiError";
    this.kind = kind;
    this.ticker = ticker;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Serializes real Alpha Vantage requests (cache misses only) so no two of
// them fire less than MIN_REQUEST_SPACING_MS apart, no matter how many
// getEtfProfile() calls are in flight - e.g. two uncached tickers requested
// via Promise.all still get spaced out, while a cache hit never enters this
// queue at all and resolves immediately.
let requestChain: Promise<void> = Promise.resolve();
let lastRequestStartedAt = 0;

function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const result = requestChain.then(async () => {
    const waitMs = MIN_REQUEST_SPACING_MS - (Date.now() - lastRequestStartedAt);
    if (waitMs > 0) {
      await sleep(waitMs);
    }
    lastRequestStartedAt = Date.now();
    return fn();
  });

  // Keep the shared queue alive even if this particular request fails -
  // the caller still sees its own rejection via `result`.
  requestChain = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}

// Alpha Vantage returns weights as fractions (e.g. "0.072"); the rest of
// this app works in percentage points (7.2), matching the Python CLI.
function toPercentagePoints(rawWeight: string): number {
  return Math.round(parseFloat(rawWeight) * 100 * 100) / 100;
}

async function fetchEtfProfileFromAlphaVantage(
  ticker: string
): Promise<EtfProfile> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    console.error("ALPHA_VANTAGE_API_KEY is not set.");
    throw new EtfApiError(
      "config_error",
      ticker,
      "Comparisons aren't available right now. Please try again later."
    );
  }

  const url = new URL(ALPHA_VANTAGE_URL);
  url.searchParams.set("function", "ETF_PROFILE");
  url.searchParams.set("symbol", ticker);
  url.searchParams.set("apikey", apiKey);

  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new EtfApiError(
      "upstream_error",
      ticker,
      UNAVAILABLE_MESSAGE
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new EtfApiError(
        "rate_limited",
        ticker,
        BUSY_MESSAGE
      );
    }
    throw new EtfApiError(
      "upstream_error",
      ticker,
      UNAVAILABLE_MESSAGE
    );
  }

  const data: AlphaVantageEtfProfileResponse = await response.json();

  // Alpha Vantage signals rate limiting and plan/quota restrictions with a
  // 200 OK response carrying "Note" (classic throttling) or "Information"
  // (newer throttling and premium-endpoint messages) instead of an HTTP
  // error status - confirmed empirically: the free tier's "1 request per
  // second" throttle comes back exactly this way.
  const throttleMessage = data.Note ?? data.Information;
  if (throttleMessage) {
    // Never pass the provider's own text on: its daily-limit message
    // contains our API key.
    const isBurstLimit = /spreading out|per minute/i.test(throttleMessage);
    throw new EtfApiError(
      "rate_limited",
      ticker,
      isBurstLimit ? BUSY_MESSAGE : DAILY_LIMIT_MESSAGE
    );
  }

  // "Error Message" means Alpha Vantage rejected the request itself, most
  // likely because the symbol isn't a recognized ticker.
  if (data["Error Message"]) {
    throw new EtfApiError(
      "invalid_ticker",
      ticker,
      noDataMessage(ticker)
    );
  }

  if (!data.holdings || !data.sectors) {
    throw new EtfApiError(
      "invalid_ticker",
      ticker,
      noDataMessage(ticker)
    );
  }

  const holdings: Holding[] = data.holdings.map((holding) => ({
    symbol: holding.symbol,
    description: holding.description,
    weight: toPercentagePoints(holding.weight),
  }));

  const sectors: SectorAllocation = {};
  for (const sector of data.sectors) {
    sectors[sector.sector] = toPercentagePoints(sector.weight);
  }

  return { ticker, holdings, sectors };
}

// Cached by ticker for 24 hours via Next's built-in persistent cache.
// Deliberately NOT wrapping fetchEtfProfileFromAlphaVantage directly in the
// throttle - the throttle must only run on a real cache miss, never on a
// hit, which is exactly what happens here: unstable_cache only invokes this
// inner function at all when nothing fresh is cached for the ticker.
// Because fetchEtfProfileFromAlphaVantage throws (never resolves) on every
// failure path, a failed lookup is a rejected promise that unstable_cache
// does not persist - only a successful EtfProfile is ever cached.
const getCachedEtfProfile = unstable_cache(
  (ticker: string) => throttled(() => fetchEtfProfileFromAlphaVantage(ticker)),
  ["etf-profile"],
  { revalidate: CACHE_SECONDS }
);

export async function getEtfProfile(ticker: string): Promise<EtfProfile> {
  const normalizedTicker = ticker.trim().toUpperCase();
  return getCachedEtfProfile(normalizedTicker);
}
