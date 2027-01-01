import { describe, expect, it } from "vitest";
import { compareFunds } from "@/lib/compare";
import { listFunds } from "@/lib/fund-data";
import { getTakeaway } from "@/lib/takeaway";

const takeaway = async (a: string, b: string) => (await compareFunds(a, b)).takeaway;

describe("getTakeaway", () => {
  it("says when one fund sits inside the other", async () => {
    const [dollars, difference, together] = await takeaway("VOO", "VTI");
    expect(dollars).toBe("If you put $100 in each fund, about $89 of each $100 would go into the same stocks.");
    expect(difference).toMatch(/^VTI holds nearly everything in VOO, plus [\d,]+ other holdings\.$/);
    expect(together).toMatch(/more of the same stocks/);
    expect((await takeaway("VTI", "VOO"))[1]).toBe(difference);
  });

  it("names the widest industry gap", async () => {
    expect((await takeaway("SCHD", "QQQ"))[1]).toMatch(/^The biggest difference is technology: [\d.]+% of QQQ, and [\d.]+% of SCHD\.$/);
  });

  it("doesn't name an industry gap when most industries are unknown", async () => {
    expect((await takeaway("VXUS", "VTI")).join(" ")).not.toMatch(/biggest difference/);
  });

  it("handles near twins", async () => {
    const twins = await takeaway("SPY", "VOO");
    expect(twins[0]).toMatch(/almost all of each \$100/);
    expect(twins[1]).toMatch(/nearly the same stocks/);
  });

  it("handles funds with nothing in common", () => {
    const none = { count: 1, weight: 100, largest: [] };
    expect(
      getTakeaway({ tickerA: "A", tickerB: "B", weightedOverlap: 0, sharedHoldings: [], unique: [none, none], sectorComparison: [] })
    ).toEqual(["A and B don't own any of the same stocks."]);
  });

  it("never tells anyone what to do", async () => {
    const funds = (await listFunds()).filter((_, index) => index % 60 === 0);
    for (const [ticker] of funds) {
      if (ticker === "VTI") continue;
      const text = (await takeaway("VTI", ticker)).join(" ");
      expect(text).not.toMatch(/should|recommend|avoid|better|worse|consider|\bNaN\b|undefined|risk/i);
    }
  });
});
