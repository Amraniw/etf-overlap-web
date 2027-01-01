import type { EtfProfile, Holding, SectorAllocation } from "./types";

// Turns a raw Alpha Vantage ETF_PROFILE body into our own shape. Kept free of
// network and cache code so it can be tested on its own.

interface RawHolding {
  symbol?: unknown;
  description?: unknown;
  weight?: unknown;
}

interface RawSector {
  sector?: unknown;
  weight?: unknown;
}

export interface RawEtfProfile {
  holdings?: RawHolding[];
  sectors?: RawSector[];
}

// What Alpha Vantage writes when a position has no ticker: cash, swaps,
// money-market balances, and some ordinary companies it failed to identify.
const NO_SYMBOL = new Set(["", "N/A", "NA/", "NONE", "NULL", "-", "--"]);

// Returns null when there is no usable ticker. Share classes are kept apart
// (BRK-A is not BRK-B) but their separators are unified: BRK.B, BRK/B and
// BRK B all become BRK-B.
export function normalizeSymbol(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const symbol = raw.trim().toUpperCase();
  if (NO_SYMBOL.has(symbol)) return null;
  return symbol.replace(/[./\s]+/g, "-");
}

// Alpha Vantage sends fractions as text ("0.072"); the app works in
// percentage points (7.2). Rounded far below the source's own precision, only
// to remove floating-point noise. Returns null when it isn't a number.
function toPercentagePoints(raw: unknown): number | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  if (typeof raw === "string" && raw.trim() === "") return null;
  const fraction = Number(raw);
  return Number.isFinite(fraction) ? Number((fraction * 100).toFixed(8)) : null;
}

// Returns null when there are no holdings to compare, which is how Alpha
// Vantage answers for a fund it doesn't cover (an empty object).
export function parseEtfProfile(ticker: string, raw: RawEtfProfile): EtfProfile | null {
  if (!Array.isArray(raw.holdings) || !Array.isArray(raw.sectors)) return null;

  const holdings: Holding[] = [];
  const bySymbol = new Map<string, Holding>();

  for (const item of raw.holdings) {
    const weight = toPercentagePoints(item.weight);
    if (weight === null) continue;

    const symbol = normalizeSymbol(item.symbol);
    const existing = symbol === null ? undefined : bySymbol.get(symbol);
    if (existing) {
      // The same security listed twice is one position held in two lines.
      existing.weight = Number((existing.weight + weight).toFixed(8));
      continue;
    }

    const holding: Holding = {
      symbol,
      description: typeof item.description === "string" ? item.description : "",
      weight,
    };
    holdings.push(holding);
    if (symbol !== null) bySymbol.set(symbol, holding);
  }

  if (holdings.length === 0) return null;

  const sectors: SectorAllocation = {};
  for (const item of raw.sectors) {
    const weight = toPercentagePoints(item.weight);
    if (typeof item.sector !== "string" || weight === null) continue;
    sectors[item.sector] = weight;
  }

  return { ticker, holdings, sectors };
}
