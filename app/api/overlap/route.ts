import { NextRequest, NextResponse } from "next/server";
import {
  calculateWeightedOverlap,
  compareSectors,
  findSharedHoldings,
  generateInsights,
} from "@/lib/analysis";
import type { EtfProfile, OverlapResult } from "@/lib/types";

interface OverlapRequestBody {
  tickerA: string;
  tickerB: string;
}

// TODO: port of the Python `etf_api.py` - fetch real holdings + sector
// weights for a ticker from its data source. Currently unimplemented.
async function getEtfProfile(ticker: string): Promise<EtfProfile> {
  throw new Error(`No data source configured yet for ticker "${ticker}"`);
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
    [etfA, etfB] = await Promise.all([
      getEtfProfile(tickerA),
      getEtfProfile(tickerB),
    ]);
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
