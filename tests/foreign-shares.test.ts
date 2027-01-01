import { describe, expect, it } from "vitest";
import { compareFunds } from "@/lib/compare";

// A company's home-market shares and its US-listed receipts (ADRs) are separate
// securities, and for now they don't count as a match. These tests hold that
// known limit in place, so a change to it is a decision and not an accident.
describe("home-market shares and US receipts of one company", () => {
  const CEMEX = { home: "MXP225611567", receipt: "US1512908898" };
  const EMBRAER = { home: "BREMBJACNOR1", receipt: "US29082A1079" };

  it("matches the same listing and keeps the other one apart", async () => {
    const { sharedHoldings } = await compareFunds("VT", "VXUS");
    const shared = new Set(sharedHoldings.map(({ id }) => id));
    for (const { home, receipt } of [CEMEX, EMBRAER]) {
      expect(shared.has(home)).toBe(true);
      expect(shared.has(receipt)).toBe(false);
    }
  });

  it("scores EWZ and ILF only on the listings they share", async () => {
    // Joining the two kinds of listing would make this about 55%.
    const { weightedOverlap } = await compareFunds("EWZ", "ILF");
    expect(weightedOverlap).toBeGreaterThan(15);
    expect(weightedOverlap).toBeLessThan(30);
  });
});
