import { describe, expect, it } from "vitest";
import { normalizeSymbol, parseEtfProfile } from "@/lib/parse";

// Made-up samples in Alpha Vantage's format, not real fund data.
const sectors = [{ sector: "ENERGY", weight: "0.25" }];

describe("normalizeSymbol", () => {
  it.each([
    ["BRK-B", "BRK-B"],
    ["BRK.B", "BRK-B"],
    ["BRK/B", "BRK-B"],
    ["brk b", "BRK-B"],
    ["  aapl ", "AAPL"],
  ])("writes %s as %s", (raw, expected) => {
    expect(normalizeSymbol(raw)).toBe(expected);
  });

  it("keeps share classes apart", () => {
    expect(normalizeSymbol("BRK.A")).not.toBe(normalizeSymbol("BRK.B"));
    expect(normalizeSymbol("GOOG")).not.toBe(normalizeSymbol("GOOGL"));
  });

  it.each(["n/a", "N/A", "", "  ", "-", "None", null, undefined, 7])(
    "treats %s as no symbol",
    (raw) => expect(normalizeSymbol(raw)).toBeNull()
  );

  it("does not mistake a real ticker for a placeholder", () => {
    expect(normalizeSymbol("NA")).toBe("NA");
  });
});

describe("parseEtfProfile", () => {
  it("turns fractions into percentage points without rounding them away", () => {
    const profile = parseEtfProfile("TEST", {
      holdings: [
        { symbol: "AAA", description: "Alpha", weight: "0.0816" },
        { symbol: "BBB", description: "Beta", weight: "0.0000123" },
      ],
      sectors,
    });
    expect(profile?.holdings.map((h) => h.weight)).toEqual([8.16, 0.00123]);
    expect(profile?.sectors).toEqual({ ENERGY: 25 });
  });

  it("keeps holdings without a symbol, so the fund's total stays honest", () => {
    const profile = parseEtfProfile("TEST", {
      holdings: [
        { symbol: "n/a", description: "US DOLLAR", weight: "0.01" },
        { symbol: "n/a", description: "SWAP", weight: "0.02" },
      ],
      sectors,
    });
    expect(profile?.holdings).toEqual([
      { symbol: null, description: "US DOLLAR", weight: 1 },
      { symbol: null, description: "SWAP", weight: 2 },
    ]);
  });

  it("adds up the same security listed twice", () => {
    const profile = parseEtfProfile("TEST", {
      holdings: [
        { symbol: "BRK.B", description: "Berkshire", weight: "0.01" },
        { symbol: "BRK-B", description: "Berkshire", weight: "0.02" },
      ],
      sectors,
    });
    expect(profile?.holdings).toEqual([
      { symbol: "BRK-B", description: "Berkshire", weight: 3 },
    ]);
  });

  it("skips weights that are not numbers", () => {
    const profile = parseEtfProfile("TEST", {
      holdings: [
        { symbol: "AAA", description: "Alpha", weight: "n/a" },
        { symbol: "BBB", description: "Beta", weight: "" },
        { symbol: "CCC", description: "Gamma", weight: "0.5" },
      ],
      sectors,
    });
    expect(profile?.holdings.map((h) => h.symbol)).toEqual(["CCC"]);
  });

  it.each([
    ["an empty object", {}],
    ["an empty holdings list", { holdings: [], sectors }],
    ["only unusable weights", { holdings: [{ symbol: "AAA", weight: "n/a" }], sectors }],
  ])("returns null for %s rather than a fund with 0%% overlap", (_, raw) => {
    expect(parseEtfProfile("TEST", raw)).toBeNull();
  });
});
