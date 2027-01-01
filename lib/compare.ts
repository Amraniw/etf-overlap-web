import {
  calculateWeightedOverlap,
  compareSectors,
  findSharedHoldings,
  findUniqueHoldings,
  industryProblem,
} from "./analysis";
import { FundError, getEtfProfile } from "./fund-data";
import { getNotices } from "./notices";
import { getTakeaway } from "./takeaway";
import type { EtfProfile, FundSource, OverlapResult } from "./types";

const sourceOf = ({ ticker, name, date, source }: EtfProfile): FundSource => ({
  ticker,
  name,
  date,
  source,
});

// The whole comparison. Throws a FundError when either fund can't be used.
export async function compareFunds(tickerA: string, tickerB: string): Promise<OverlapResult> {
  const [etfA, etfB] = await Promise.all([getEtfProfile(tickerA), getEtfProfile(tickerB)]);
  if (etfA.ticker === etfB.ticker) {
    throw new FundError("invalid_ticker", etfA.ticker, "Enter two different tickers to compare.");
  }

  const sharedHoldings = findSharedHoldings(etfA, etfB).sort((a, b) => b.sharedWeight - a.sharedWeight);
  const weightedOverlap = calculateWeightedOverlap(sharedHoldings);
  const noIndustries = industryProblem(etfA, etfB);

  const facts: Omit<OverlapResult, "takeaway" | "funds" | "notices"> = {
    tickerA: etfA.ticker,
    tickerB: etfB.ticker,
    weightedOverlap,
    sharedHoldings,
    sharedCount: sharedHoldings.length,
    unique: [findUniqueHoldings(etfA, etfB), findUniqueHoldings(etfB, etfA)],
    sectorComparison: noIndustries ? [] : compareSectors(etfA, etfB),
    industryProblem: noIndustries,
  };
  return {
    ...facts,
    takeaway: getTakeaway(facts),
    funds: [sourceOf(etfA), sourceOf(etfB)],
    notices: getNotices(etfA, etfB),
  };
}
