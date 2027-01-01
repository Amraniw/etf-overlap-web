import { NextRequest, NextResponse } from "next/server";
import {
  calculateWeightedOverlap,
  compareSectors,
  findSharedHoldings,
  generateInsights,
} from "@/lib/analysis";
import { EtfApiError, getEtfProfile, type EtfApiErrorKind } from "@/lib/etf-api";
import type { EtfProfile, OverlapResult } from "@/lib/types";

interface OverlapRequestBody {
  tickerA: string;
  tickerB: string;
}

// Maps each classified failure mode to the HTTP status a client should act
// on - e.g. a frontend can retry automatically on 429 but not on 404.
const ETF_API_ERROR_STATUS: Record<EtfApiErrorKind, number> = {
  rate_limited: 429,
  invalid_ticker: 404,
  upstream_error: 502,
  config_error: 500,
};

export async function POST(request: NextRequest) {
  let body: OverlapRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const { tickerA, tickerB } = body;

  if (!tickerA || !tickerB) {
    return NextResponse.json(
      { error: "Both tickerA and tickerB are required." },
      { status: 400 }
    );
  }

  let etfA: EtfProfile;
  let etfB: EtfProfile;
  try {
    // getEtfProfile() caches by ticker and internally spaces out real
    // Alpha Vantage requests (see lib/etf-api.ts), so it's safe to request
    // both tickers concurrently here: cache hits resolve immediately, and
    // any genuinely uncached requests are still throttled correctly.
    [etfA, etfB] = await Promise.all([
      getEtfProfile(tickerA),
      getEtfProfile(tickerB),
    ]);
  } catch (error) {
    if (error instanceof EtfApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: ETF_API_ERROR_STATUS[error.kind] }
      );
    }

    console.error("Overlap request failed:", error);
    return NextResponse.json(
      { error: "Something went wrong on our side. Please try again in a minute." },
      { status: 500 }
    );
  }

  const sharedHoldings = findSharedHoldings(etfA, etfB);
  const weightedOverlap = calculateWeightedOverlap(sharedHoldings);
  const sectorComparison = compareSectors(etfA, etfB);
  const insights = generateInsights(
    tickerA,
    tickerB,
    weightedOverlap,
    sharedHoldings,
    sectorComparison
  );

  const result: OverlapResult = {
    tickerA,
    tickerB,
    weightedOverlap,
    sharedHoldings,
    sectorComparison,
    insights,
  };

  return NextResponse.json(result);
}
