import { NextRequest, NextResponse } from "next/server";
import {
  calculateWeightedOverlap,
  compareSectors,
  findSharedHoldings,
  generateInsights,
} from "@/lib/analysis";
import { FundError, getEtfProfile, type FundErrorKind } from "@/lib/fund-data";
import { getNotices } from "@/lib/notices";
import { secondsToWait } from "@/lib/rate-limit";
import type { EtfProfile, FundSource, OverlapResult } from "@/lib/types";

const ERROR_STATUS: Record<FundErrorKind, number> = {
  invalid_ticker: 400,
  unknown_ticker: 404,
  not_an_etf: 422,
  not_covered: 422,
  bad_data: 500,
};

const fail = (error: string, status: number, headers?: HeadersInit) =>
  NextResponse.json({ error }, { status, headers });

const sourceOf = ({ ticker, name, date, source }: EtfProfile): FundSource => ({
  ticker,
  name,
  date,
  source,
});

export async function POST(request: NextRequest) {
  // Vercel sets this header itself, so a visitor can't fake it there.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const wait = secondsToWait(visitor);
  if (wait > 0) {
    return fail("That's a lot of comparisons at once. Please wait a minute and try again.", 429, {
      "Retry-After": String(wait),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Request body must be valid JSON.", 400);
  }

  const { tickerA, tickerB } = (body ?? {}) as Record<string, unknown>;
  if (typeof tickerA !== "string" || typeof tickerB !== "string" || !tickerA || !tickerB) {
    return fail("Both tickerA and tickerB are required.", 400);
  }

  let etfA: EtfProfile;
  let etfB: EtfProfile;
  try {
    [etfA, etfB] = await Promise.all([getEtfProfile(tickerA), getEtfProfile(tickerB)]);
  } catch (error) {
    if (error instanceof FundError) {
      if (error.kind === "bad_data") console.error("Damaged fund data:", error.ticker);
      return fail(error.message, ERROR_STATUS[error.kind]);
    }
    console.error("Overlap request failed:", error);
    return fail("Something went wrong on our side. Please try again in a minute.", 500);
  }

  if (etfA.ticker === etfB.ticker) {
    return fail("Enter two different tickers to compare.", 400);
  }

  const sharedHoldings = findSharedHoldings(etfA, etfB);
  const weightedOverlap = calculateWeightedOverlap(sharedHoldings);
  const sectorComparison = compareSectors(etfA, etfB);

  const result: OverlapResult = {
    tickerA: etfA.ticker,
    tickerB: etfB.ticker,
    weightedOverlap,
    sharedHoldings,
    sectorComparison,
    insights: generateInsights(
      etfA.ticker,
      etfB.ticker,
      weightedOverlap,
      sharedHoldings,
      sectorComparison
    ),
    funds: [sourceOf(etfA), sourceOf(etfB)],
    notices: getNotices(etfA, etfB),
  };

  return NextResponse.json(result);
}
