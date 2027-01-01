import { describe, expect, it } from "vitest";
import { calculateWeightedOverlap, compareSectors, findSharedHoldings, findUniqueHoldings } from "@/lib/analysis";
import type { EtfProfile } from "@/lib/types";

function fund(ticker: string, holdings: Array<[string, number]>): EtfProfile {
  return {
    ticker,
    name: ticker,
    date: "2026-09-30",
    source: "",
    total: 100,
    inFunds: 0,
    inNotes: 0,
    sellsCalls: false,
    holdings: holdings.map(([id, weight]) => ({ id, symbol: id, description: id, weight, sector: "Energy" })),
    sectors: {},
  };
}

const score = (a: EtfProfile, b: EtfProfile) =>
  calculateWeightedOverlap(findSharedHoldings(a, b));

describe("overlap score", () => {
  it("is 100 for identical funds", () => {
    const a = fund("A", [["X", 60], ["Y", 30], ["Z", 10]]);
    expect(score(a, a)).toBeCloseTo(100);
  });

  it("is 0 when nothing is shared", () => {
    const a = fund("A", [["X", 100]]);
    const b = fund("B", [["Y", 100]]);
    expect(findSharedHoldings(a, b)).toEqual([]);
    expect(score(a, b)).toBe(0);
  });

  it("adds the smaller weight of each shared holding", () => {
    const a = fund("A", [["X", 60], ["Y", 40]]);
    const b = fund("B", [["X", 25], ["Y", 50], ["Z", 25]]);
    expect(score(a, b)).toBe(65);
  });

  it("is the same in both directions", () => {
    const a = fund("A", [["X", 50], ["Y", 30], ["V", 20]]);
    const b = fund("B", [["Y", 45], ["X", 15], ["Z", 41], ["W", -1]]);
    expect(score(a, b)).toBe(score(b, a));
    expect(findSharedHoldings(a, b)).toHaveLength(findSharedHoldings(b, a).length);
  });

  it("matches on the security ID, not the ticker", () => {
    const a = fund("A", [["US1", 50]]);
    const b = fund("B", [["US2", 50]]);
    a.holdings[0].symbol = b.holdings[0].symbol = "SAME";
    expect(findSharedHoldings(a, b)).toEqual([]);
  });

  it("does not let a negative position lower the score", () => {
    const a = fund("A", [["X", 50], ["Y", 50]]);
    const b = fund("B", [["X", 110], ["Y", -10]]);
    expect(score(a, b)).toBe(50);
  });

  it("reports incomplete data as it is, without scaling it up", () => {
    const complete = fund("A", [["X", 50], ["Y", 50]]);
    const incomplete = fund("B", [["X", 50]]);
    expect(score(complete, incomplete)).toBe(50);
  });
});

describe("findUniqueHoldings", () => {
  it("lists what the other fund doesn't hold, largest first", () => {
    const a = fund("A", [["X", 50], ["Y", 10], ["Z", 30], ["W", -5]]);
    const b = fund("B", [["X", 1]]);
    const unique = findUniqueHoldings(a, b);
    expect(unique).toMatchObject({ count: 2, weight: 40 });
    expect(unique.largest.map(({ id }) => id)).toEqual(["Z", "Y"]);
    expect(findUniqueHoldings(b, a)).toEqual({ count: 0, weight: 0, largest: [] });
  });
});

describe("compareSectors", () => {
  it("keeps an industry that only one fund holds", () => {
    const a = { ...fund("A", [["X", 1]]), sectors: { Energy: 5 } };
    const b = { ...fund("B", [["X", 1]]), sectors: { Finance: 3 } };
    expect(compareSectors(a, b)).toEqual([
      { sector: "Energy", weightA: 5, weightB: 0, difference: 5, largest: [{ id: "X", symbol: "X", description: "X", weightA: 1, weightB: 1 }] },
      { sector: "Finance", weightA: 0, weightB: 3, difference: 3, largest: [] },
    ]);
  });

  it("lists the biggest holdings of both funds in an industry", () => {
    const a = { ...fund("A", [["X", 4], ["Y", 1]]), sectors: { Energy: 5 } };
    const b = { ...fund("B", [["X", 2], ["Z", 3]]), sectors: { Energy: 5 } };
    const [row] = compareSectors(a, b);
    expect(row.largest.map(({ id, weightA, weightB }) => [id, weightA, weightB])).toEqual([
      ["X", 4, 2],
      ["Z", 0, 3],
      ["Y", 1, 0],
    ]);
  });
});
