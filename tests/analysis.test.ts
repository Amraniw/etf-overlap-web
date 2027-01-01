import { describe, expect, it } from "vitest";
import { calculateWeightedOverlap, findSharedHoldings } from "@/lib/analysis";
import type { EtfProfile } from "@/lib/types";

function fund(ticker: string, holdings: Array<[string | null, number]>): EtfProfile {
  return {
    ticker,
    holdings: holdings.map(([symbol, weight]) => ({
      symbol,
      description: symbol ?? "US DOLLAR",
      weight,
    })),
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
    const a = fund("A", [["X", 50], ["Y", 30], [null, 20]]);
    const b = fund("B", [["Y", 45], ["X", 15], ["Z", 41], [null, -1]]);
    expect(score(a, b)).toBe(score(b, a));
    expect(findSharedHoldings(a, b)).toHaveLength(findSharedHoldings(b, a).length);
  });

  it("never matches holdings that have no symbol", () => {
    const a = fund("A", [["X", 50], [null, 25], [null, 25]]);
    const b = fund("B", [["X", 50], [null, 50]]);
    expect(findSharedHoldings(a, b).map((h) => h.symbol)).toEqual(["X"]);
    expect(score(a, b)).toBe(50);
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
