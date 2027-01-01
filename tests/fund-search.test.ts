import { describe, expect, it } from "vitest";
import { listFunds } from "@/lib/fund-data";
import { searchFunds } from "@/lib/fund-search";

// The real list, largest funds first.
const funds = await listFunds();
const find = (query: string, limit = 7) => searchFunds(funds, query, limit).map(([ticker]) => ticker);

describe("searchFunds", () => {
  it.each([
    ["spy", "SPY"],
    ["VOO", "VOO"],
    ["vanguard total stock", "VTI"],
    ["vanguard 500", "VOO"],
    ["invesco qqq", "QQQ"],
    ["schwab us dividend", "SCHD"],
    ["ark innovation", "ARKK"],
  ])("puts the right fund first for %j", (query, ticker) => expect(find(query)[0]).toBe(ticker));

  it.each(["S&P 500", "s and p 500", "sp500", "SP 500"])("understands %j", (query) => {
    expect(find(query)).toEqual(expect.arrayContaining(["SPY", "IVV"]));
  });

  it.each(["S&P 500", "s&p", "s and p 500", "sp500"])("offers the plain S&P 500 funds first for %j", (query) => {
    expect(find(query, 3)).toEqual(["SPY", "VOO", "IVV"]);
  });

  it.each(["nasdaq", "Nasdaq 100", "nasdaq-100"])("offers QQQ first for %j", (query) => {
    expect(find(query)[0]).toBe("QQQ");
  });

  it("finds VOO by its index as well as its name", () => {
    expect(find("vanguard s&p 500")).toContain("VOO");
  });

  it("starts with tickers that begin with what was typed", () => {
    expect(find("vo").every((ticker) => ticker.startsWith("VO"))).toBe(true);
  });

  it("finds nothing for nonsense, blanks and symbols", () => {
    for (const query of ["zzzzqq", "", "   ", "&", "(.*)"]) expect(find(query)).toEqual([]);
  });

  it("lists only exchange-traded tickers", () => {
    expect(funds.filter(([ticker]) => !/^[A-Z]{1,4}$/.test(ticker))).toEqual([]);
  });

  it("stops at the limit", () => expect(find("vanguard", 3)).toHaveLength(3));
});
