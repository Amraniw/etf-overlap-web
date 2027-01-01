import {
  EtfProfile,
  Holding,
  Insight,
  SectorComparisonRow,
  SharedHolding,
} from "./types";

export function findSharedHoldings(
  etfA: EtfProfile,
  etfB: EtfProfile
): SharedHolding[] {
  const holdingsB = new Map<string, Holding>();
  for (const holding of etfB.holdings) {
    if (holding.symbol !== null) holdingsB.set(holding.symbol, holding);
  }

  const shared: SharedHolding[] = [];

  for (const holdingA of etfA.holdings) {
    // Without a ticker there is nothing to show two positions are the same.
    if (holdingA.symbol === null) continue;
    const holdingB = holdingsB.get(holdingA.symbol);
    if (!holdingB) continue;
    // A negative weight is a short or a cash adjustment, not shared ownership.
    if (holdingA.weight < 0 || holdingB.weight < 0) continue;

    shared.push({
      symbol: holdingA.symbol,
      description: holdingA.description,
      weightA: holdingA.weight,
      weightB: holdingB.weight,
      sharedWeight: Math.min(holdingA.weight, holdingB.weight),
    });
  }

  return shared;
}

export function calculateWeightedOverlap(sharedHoldings: SharedHolding[]): number {
  return sharedHoldings.reduce((total, holding) => total + holding.sharedWeight, 0);
}

export function compareSectors(
  etfA: EtfProfile,
  etfB: EtfProfile
): SectorComparisonRow[] {
  const comparisons: SectorComparisonRow[] = [];

  for (const [sector, weightA] of Object.entries(etfA.sectors)) {
    const weightB = etfB.sectors[sector];
    if (weightB === undefined) continue;

    comparisons.push({
      sector,
      weightA,
      weightB,
      difference: Math.abs(weightA - weightB),
    });
  }

  return comparisons;
}

export function generateInsights(
  tickerA: string,
  tickerB: string,
  weightedOverlap: number,
  sharedHoldings: SharedHolding[],
  sectorComparison: SectorComparisonRow[]
): Insight[] {
  const insights: Insight[] = [];

  let overlapLevel: string;
  if (weightedOverlap >= 50) {
    overlapLevel = "high";
  } else if (weightedOverlap >= 25) {
    overlapLevel = "moderate";
  } else {
    overlapLevel = "low";
  }
  insights.push({
    message: `${tickerA} and ${tickerB} have ${overlapLevel} overlap at ${weightedOverlap.toFixed(1)}%.`,
    severity: "info",
  });

  // [...sharedHoldings] copies before sorting - Array.sort() mutates in place,
  // and the caller's array shouldn't change as a side effect of this call.
  const topShared = [...sharedHoldings]
    .sort((a, b) => b.sharedWeight - a.sharedWeight)
    .slice(0, 3);

  if (topShared.length > 0) {
    const topList = topShared
      .map((holding) => `${holding.symbol} (${holding.sharedWeight.toFixed(1)}%)`)
      .join(", ");
    insights.push({
      message: `Top shared holdings: ${topList}.`,
      severity: "info",
    });
  }

  if (sectorComparison.length > 0) {
    const largestDiffSector = sectorComparison.reduce((largest, row) =>
      row.difference > largest.difference ? row : largest
    );

    if (largestDiffSector.difference === 0) {
      insights.push({
        message: `${tickerA} and ${tickerB} have equal exposure in ${largestDiffSector.sector}.`,
        severity: "info",
      });
    } else {
      const higherEtf =
        largestDiffSector.weightA > largestDiffSector.weightB ? tickerA : tickerB;

      insights.push({
        message: `Largest sector difference: ${largestDiffSector.sector} (${largestDiffSector.difference.toFixed(1)} points), where ${higherEtf} has the higher weight.`,
        severity: "info",
      });
    }
  }

  if (weightedOverlap >= 50) {
    insights.push({
      message: `Diversification warning: ${tickerA} and ${tickerB} overlap significantly, so holding both may not meaningfully reduce risk.`,
      severity: "warning",
    });
  }

  return insights;
}
