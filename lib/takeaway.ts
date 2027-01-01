import { UNCLASSIFIED } from "./analysis";
import type { OverlapResult } from "./types";

type Facts = Pick<
  OverlapResult,
  "tickerA" | "tickerB" | "weightedOverlap" | "sharedHoldings" | "unique" | "sectorComparison"
>;

// Under this share of a fund, what the other lacks hardly matters.
const ALMOST_NOTHING = 2;
// Smaller gaps than this are too close to call a difference.
const CLEAR_GAP = 5;
// With more than this unclassified, as in most international funds, we can't
// tell which industry really differs the most.
const TOO_MUCH_UNKNOWN = 20;

const oneDecimal = (value: number) => `${value.toFixed(1)}%`;

// The result in two or three everyday sentences. They describe the funds and
// never say what to do about it.
export function getTakeaway(facts: Facts): string[] {
  const { tickerA, tickerB, sharedHoldings } = facts;
  if (sharedHoldings.length === 0) {
    return [`${tickerA} and ${tickerB} don't own any of the same stocks.`];
  }
  return [inDollars(facts), mainDifference(facts), together(facts)].filter((text) => text !== null);
}

function inDollars({ weightedOverlap }: Facts): string {
  const dollars = Math.round(weightedOverlap);
  const amount =
    dollars >= 100 ? "almost all" : dollars < 1 ? "less than $1" : `about $${dollars}`;
  return `If you put $100 in each fund, ${amount} of each $100 would go into the same stocks.`;
}

function mainDifference({ tickerA, tickerB, unique, sectorComparison }: Facts): string | null {
  const [onlyA, onlyB] = unique;
  if (onlyA.weight < ALMOST_NOTHING && onlyB.weight < ALMOST_NOTHING) {
    return sayGap(tickerA, tickerB, sectorComparison) ?? "They hold nearly the same stocks, in nearly the same amounts.";
  }
  // One fund sits inside the other.
  for (const [inner, outer, left, extra] of [
    [tickerA, tickerB, onlyA, onlyB],
    [tickerB, tickerA, onlyB, onlyA],
  ] as const) {
    if (left.weight < ALMOST_NOTHING && extra.count > 1) {
      return `${outer} holds nearly everything in ${inner}, plus ${extra.count.toLocaleString("en-US")} other holdings.`;
    }
  }
  return sayGap(tickerA, tickerB, sectorComparison);
}

function sayGap(tickerA: string, tickerB: string, rows: Facts["sectorComparison"]): string | null {
  const unknown = rows.find(({ sector }) => sector === UNCLASSIFIED);
  if (unknown && Math.max(unknown.weightA, unknown.weightB) > TOO_MUCH_UNKNOWN) return null;

  const [widest] = rows
    .filter(({ sector }) => sector !== UNCLASSIFIED)
    .sort((a, b) => b.difference - a.difference);
  if (!widest || widest.difference < CLEAR_GAP) return null;
  const [more, less] =
    widest.weightA >= widest.weightB
      ? [{ ticker: tickerA, weight: widest.weightA }, { ticker: tickerB, weight: widest.weightB }]
      : [{ ticker: tickerB, weight: widest.weightB }, { ticker: tickerA, weight: widest.weightA }];
  return `The biggest difference is ${widest.sector.toLowerCase()}: ${oneDecimal(more.weight)} of ${more.ticker}, and ${oneDecimal(less.weight)} of ${less.ticker}.`;
}

// Same limits as the label beside the score.
function together({ weightedOverlap }: Facts): string {
  if (weightedOverlap >= 50) return "Owning both mostly means owning more of the same stocks.";
  if (weightedOverlap >= 25) return "Owning both means part of the money doubles up and the rest goes elsewhere.";
  return "Owning both mostly means owning different stocks.";
}
