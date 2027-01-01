// Weights throughout this file are percentage-point values, not fractions.
// e.g. 7.2 means the position/sector is 7.2% of the fund.

export interface Holding {
  // null when the source gives no ticker: cash, swaps, unidentified companies.
  // These count towards the fund but can never be matched with another fund.
  symbol: string | null;
  description: string;
  weight: number;
}

export type SectorAllocation = Record<string, number>;

export interface EtfProfile {
  ticker: string;
  holdings: Holding[];
  sectors: SectorAllocation;
}

export interface SharedHolding {
  symbol: string;
  description: string;
  weightA: number;
  weightB: number;
  // min(weightA, weightB) - the standard overlap convention: the portion of
  // each fund that "cancels out" if you held both.
  sharedWeight: number;
}

export interface SectorComparisonRow {
  sector: string;
  weightA: number;
  weightB: number;
  // abs(weightA - weightB) - always non-negative; magnitude of divergence,
  // not direction. Matches the Python CLI's abs() calculation.
  difference: number;
}

export type InsightSeverity = "info" | "warning";

export interface Insight {
  message: string;
  severity: InsightSeverity;
}

export interface OverlapResult {
  tickerA: string;
  tickerB: string;
  weightedOverlap: number;
  sharedHoldings: SharedHolding[];
  sectorComparison: SectorComparisonRow[];
  insights: Insight[];
}
