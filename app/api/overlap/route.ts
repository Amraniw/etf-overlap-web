import { NextRequest, NextResponse } from "next/server";
import {
  calculateWeightedOverlap,
  compareSectors,
  findSharedHoldings,
  generateInsights,
} from "@/lib/analysis";
import { getEtfProfile } from "@/lib/etf-api";
import type { EtfProfile, OverlapResult } from "@/lib/types";

interface OverlapRequestBody {
  tickerA: string;
  tickerB: string;
}

// Alpha Vantage's free tier throttles to 1 request/second. Fetching both
// ETFs at once would trip that limit, so we space the two calls out -
// mirroring the `time.sleep(1.2)` the Python CLI used between calls.
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
    etfA = await getEtfProfile(tickerA);
    await sleep(1200);
    etfB = await getEtfProfile(tickerB);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch ETF data.",
      },
      { status: 501 }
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
