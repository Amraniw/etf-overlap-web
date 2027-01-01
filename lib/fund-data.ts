import { readFile } from "node:fs/promises";
import path from "node:path";
import { UNCLASSIFIED } from "./analysis";
import { normalizeTicker, tickerProblem } from "./ticker";
import type { EtfProfile, Holding, SectorAllocation } from "./types";

// Fund holdings come from N-PORT reports that funds file with the SEC. They are
// prepared ahead of time by scripts/sec and shipped with the site, so a lookup
// needs no outside service, API key or quota.
const DATA_DIR = path.join(process.cwd(), "data");

export type FundErrorKind =
  | "invalid_ticker"
  | "unknown_ticker"
  | "not_an_etf"
  | "not_covered"
  | "bad_data";

export class FundError extends Error {
  constructor(
    readonly kind: FundErrorKind,
    readonly ticker: string,
    message: string
  ) {
    super(message);
    this.name = "FundError";
  }
}

type UnavailableReason =
  | "small"
  | "no-filing"
  | "bonds"
  | "no-stocks"
  | "funds"
  | "contracts"
  | "closed";

interface FundIndex {
  funds: Record<string, string>;
  unavailable: Record<string, UnavailableReason>;
  companies: Record<string, string>;
}

interface SecurityTable {
  industries: string[];
  table: Record<string, [name: string, ticker: string, industry: number]>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(path.join(DATA_DIR, file), "utf8"));
}

// Kept in memory once read. A failed read is forgotten, so the next visitor
// gets a fresh try instead of a remembered failure.
const loaded = new Map<string, Promise<unknown>>();
function readOnce<T>(file: string, check: (value: unknown) => value is T): Promise<T> {
  const existing = loaded.get(file) as Promise<T> | undefined;
  if (existing) return existing;
  const reading = readJson(file).then((value) => {
    if (!check(value)) throw new Error(`data/${file} is not in the expected format`);
    return value;
  });
  loaded.set(file, reading);
  reading.catch(() => loaded.delete(file));
  return reading;
}

const isIndex = (value: unknown): value is FundIndex =>
  isRecord(value) &&
  isRecord(value.funds) &&
  isRecord(value.unavailable) &&
  isRecord(value.companies);

const isSecurityTable = (value: unknown): value is SecurityTable =>
  isRecord(value) && Array.isArray(value.industries) && isRecord(value.table);

const UNAVAILABLE_MESSAGES: Record<UnavailableReason, (ticker: string) => string> = {
  small: (ticker) =>
    `${ticker} is a small fund, and we only cover ETFs with at least $100 million in assets.`,
  "no-filing": (ticker) =>
    `${ticker} doesn't publish the holdings report we use. This is common for funds that hold gold, oil or crypto, and for very new funds.`,
  bonds: (ticker) =>
    `${ticker} holds mostly bonds. For now we only compare ETFs that hold stocks.`,
  "no-stocks": (ticker) =>
    `${ticker} doesn't list any stocks in its holdings report, so there's nothing to compare.`,
  funds: (ticker) =>
    `${ticker} mostly holds other funds instead of stocks, so its score would look lower than it really is.`,
  contracts: (ticker) =>
    `${ticker} mostly holds cash and contracts, such as swaps and options, instead of stocks, so its score would look lower than it really is.`,
  closed: (ticker) =>
    `${ticker} hasn't published its holdings in over a year. It may have closed or merged.`,
};

export function buildProfile(raw: unknown, securities: SecurityTable): EtfProfile | null {
  if (
    !isRecord(raw) ||
    typeof raw.ticker !== "string" ||
    typeof raw.name !== "string" ||
    typeof raw.source !== "string" ||
    typeof raw.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(raw.date) ||
    typeof raw.total !== "number" ||
    typeof raw.inFunds !== "number" ||
    !Array.isArray(raw.holdings) ||
    raw.holdings.length === 0
  ) {
    return null;
  }

  const holdings: Holding[] = [];
  const sectors: SectorAllocation = {};
  for (const row of raw.holdings as unknown[]) {
    if (!Array.isArray(row) || typeof row[0] !== "string" || !Number.isFinite(row[1])) return null;
    const [id, weight] = row as [string, number];
    const [name, ticker, industry] = securities.table[id] ?? [id, "", -1];
    const sector = securities.industries[industry] ?? UNCLASSIFIED;
    holdings.push({ id, symbol: ticker, description: name, weight, sector });
    sectors[sector] = (sectors[sector] ?? 0) + weight;
  }

  return {
    ticker: raw.ticker,
    name: raw.name,
    date: raw.date,
    source: raw.source,
    total: raw.total,
    inFunds: raw.inFunds,
    holdings,
    sectors,
  };
}

// Every fund we can compare, largest first.
export async function listFunds(): Promise<Array<[ticker: string, name: string]>> {
  return Object.entries((await readOnce("index.json", isIndex)).funds);
}

export async function getEtfProfile(input: string): Promise<EtfProfile> {
  const ticker = normalizeTicker(input);
  // Also keeps anything that isn't a ticker out of the file path below.
  const problem = tickerProblem(input);
  if (problem) throw new FundError("invalid_ticker", ticker, problem);

  const index = await readOnce("index.json", isIndex);

  if (!Object.hasOwn(index.funds, ticker)) {
    if (Object.hasOwn(index.unavailable, ticker)) {
      const message = UNAVAILABLE_MESSAGES[index.unavailable[ticker]](ticker);
      throw new FundError("not_covered", ticker, message);
    }
    if (Object.hasOwn(index.companies, ticker)) {
      throw new FundError(
        "not_an_etf",
        ticker,
        `${ticker} is the ticker for ${index.companies[ticker]}, which isn't an ETF we can compare.`
      );
    }
    if (/^[A-Z]{4,5}X$/.test(ticker)) {
      throw new FundError(
        "not_an_etf",
        ticker,
        `${ticker} looks like a mutual fund. We only compare ETFs.`
      );
    }
    throw new FundError(
      "unknown_ticker",
      ticker,
      `We couldn't find ${ticker}. We only cover ETFs listed in the US, so funds from Canada and other countries aren't included.`
    );
  }

  const [raw, securities] = await Promise.all([
    readJson(`funds/etf-${ticker}.json`),
    readOnce("securities.json", isSecurityTable),
  ]);
  const profile = buildProfile(raw, securities);
  if (!profile) {
    throw new FundError(
      "bad_data",
      ticker,
      `The holdings data for ${ticker} looks damaged, so we can't show a score for it.`
    );
  }
  return profile;
}
