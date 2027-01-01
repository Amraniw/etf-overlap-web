import {
  EtfProfile,
  Holding,
  Insight,
  SectorComparisonRow,
  SectorHolding,
  SharedHolding,
  UniqueHoldings,
} from "./types";

// Companies the SEC has no industry code for, mostly ones listed outside the US.
export const UNCLASSIFIED = "Not classified";

export function findSharedHoldings(
  etfA: EtfProfile,
  etfB: EtfProfile
): SharedHolding[] {
  const holdingsB = new Map<string, Holding>(
    etfB.holdings.map((holding) => [holding.id, holding])
  );

  const shared: SharedHolding[] = [];

  for (const holdingA of etfA.holdings) {
    const holdingB = holdingsB.get(holdingA.id);
    if (!holdingB) continue;
    // A negative weight is a short or a cash adjustment, not shared ownership.
    if (holdingA.weight < 0 || holdingB.weight < 0) continue;

    shared.push({
      id: holdingA.id,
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

const UNIQUE_SHOWN = 8;

// What `etf` holds that `other` doesn't.
export function findUniqueHoldings(etf: EtfProfile, other: EtfProfile): UniqueHoldings {
  const held = new Set(other.holdings.filter(({ weight }) => weight >= 0).map(({ id }) => id));
  const unique = etf.holdings.filter(({ id, weight }) => weight > 0 && !held.has(id));
  return {
    count: unique.length,
    weight: unique.reduce((total, { weight }) => total + weight, 0),
    largest: unique
      .sort((a, b) => b.weight - a.weight)
      .slice(0, UNIQUE_SHOWN)
      .map(({ id, symbol, description, weight }) => ({ id, symbol, description, weight })),
  };
}

const LARGEST_SHOWN = 5;

function largestIn(sector: string, etfA: EtfProfile, etfB: EtfProfile): SectorHolding[] {
  const found = new Map<string, SectorHolding>();
  for (const [etf, side] of [[etfA, "weightA"], [etfB, "weightB"]] as const) {
    for (const { id, symbol, description, weight, sector: group } of etf.holdings) {
      if (group !== sector) continue;
      const entry = found.get(id) ?? { id, symbol, description, weightA: 0, weightB: 0 };
      entry[side] = weight;
      found.set(id, entry);
    }
  }
  return [...found.values()]
    .sort((x, y) => Math.max(y.weightA, y.weightB) - Math.max(x.weightA, x.weightB))
    .slice(0, LARGEST_SHOWN);
}

export function compareSectors(
  etfA: EtfProfile,
  etfB: EtfProfile
): SectorComparisonRow[] {
  const comparisons: SectorComparisonRow[] = [];

  // A group only one fund holds is a real difference, so it stays in at 0%.
  const sectors = new Set([...Object.keys(etfA.sectors), ...Object.keys(etfB.sectors)]);
  for (const sector of sectors) {
    const weightA = etfA.sectors[sector] ?? 0;
    const weightB = etfB.sectors[sector] ?? 0;

    comparisons.push({
      sector,
      weightA,
      weightB,
      difference: Math.abs(weightA - weightB),
      largest: largestIn(sector, etfA, etfB),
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
      .map((holding) => `${holding.symbol || holding.description} (${holding.sharedWeight.toFixed(1)}%)`)
      .join(", ");
    insights.push({
      message: `Top shared holdings: ${topList}.`,
      severity: "info",
    });
  }

  const classified = sectorComparison.filter((row) => row.sector !== UNCLASSIFIED);
  if (classified.length > 0) {
    const largestDiffSector = classified.reduce((largest, row) =>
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
        message: `Largest industry difference: ${largestDiffSector.sector} (${largestDiffSector.difference.toFixed(1)} points), where ${higherEtf} has the higher weight.`,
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
