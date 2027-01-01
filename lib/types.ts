// Weights throughout this file are percentage-point values, not fractions.
// e.g. 7.2 means the position/sector is 7.2% of the fund.

export interface Holding {
  // The security's ISIN, the worldwide ID used to match holdings between funds.
  id: string;
  // Only for display. Empty when the security has no US ticker we know of.
  symbol: string;
  description: string;
  weight: number;
  sector: string;
}

export type SectorAllocation = Record<string, number>;

export interface EtfProfile {
  ticker: string;
  name: string;
  // The day the holdings are from, as YYYY-MM-DD. Not the day they were filed.
  date: string;
  source: string;
  // Everything in the fund, including cash and other positions with no ID.
  total: number;
  // The part held through other funds.
  inFunds: number;
  // The part in notes that pay income from options instead of following stocks.
  inNotes: number;
  // Covered-call funds and others that sell call options on what they own.
  sellsCalls: boolean;
  holdings: Holding[];
  sectors: SectorAllocation;
}

export interface SharedHolding {
  id: string;
  symbol: string;
  description: string;
  weightA: number;
  weightB: number;
  // min(weightA, weightB) - the standard overlap convention: the portion of
  // each fund that "cancels out" if you held both.
  sharedWeight: number;
}

// What one fund holds that the other doesn't.
export interface UniqueHoldings {
  count: number;
  weight: number;
  largest: Array<Pick<Holding, "id" | "symbol" | "description" | "weight">>;
}

export interface SectorHolding {
  id: string;
  symbol: string;
  description: string;
  weightA: number;
  weightB: number;
}

export interface SectorComparisonRow {
  sector: string;
  weightA: number;
  weightB: number;
  // abs(weightA - weightB) - always non-negative; magnitude of divergence,
  // not direction. Matches the Python CLI's abs() calculation.
  difference: number;
  // The biggest holdings in this group across both funds.
  largest: SectorHolding[];
}

export interface FundSource {
  ticker: string;
  name: string;
  date: string;
  source: string;
}

export interface OverlapResult {
  tickerA: string;
  tickerB: string;
  weightedOverlap: number;
  // Largest first. Pages for very large pairs start with only some of them.
  sharedHoldings: SharedHolding[];
  sharedCount: number;
  // For the first fund, then the second.
  unique: [UniqueHoldings, UniqueHoldings];
  // Empty when too little of either fund has a known industry.
  sectorComparison: SectorComparisonRow[];
  // Why there is no industry comparison, when there isn't one.
  industryProblem: string | null;
  // The result in two or three plain sentences.
  takeaway: string[];
  funds: [FundSource, FundSource];
  // What a reader should know before trusting the score.
  notices: string[];
}
