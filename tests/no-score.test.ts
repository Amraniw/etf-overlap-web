import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compareFunds } from "@/lib/compare";
import { parseHoldings } from "@/scripts/sec/nport.mjs";
import { measure, whyNoScore } from "@/scripts/sec/no-score.mjs";

const stock = (weight: number, isin = "US0000000001", extra = {}) => ({
  name: "A company", isin, weight, asset: "EC", issuer: "CORP", ...extra,
});
const contract = (kind: string, percent: number, extra = {}) => ({
  name: "A contract", isin: "", weight: 0.1, asset: "DERIVATIVE", issuer: "OTHER",
  contract: { kind, market: "DE", notional: percent * 10, currency: "USD", side: "", option: "", ...extra },
});
// Worth $1,000, so 1% is $10.
const fund = (...holdings: object[]) => ({ netAssets: 1000, holdings });

describe("whyNoScore", () => {
  it.each([
    ["a leveraged fund", fund(stock(38), contract("SWP", 262)), ["contracts", 38, 262]],
    ["a leveraged fund that is almost all matched", fund(stock(93), contract("FUT", 110)), ["contracts", 93, 110]],
    ["an inverse fund", fund(contract("SWP", 300)), ["contracts", 0, 300]],
    ["bets against stocks", fund(stock(94), stock(-23, "US0000000002")), ["short", 23]],
    ["borrowing", fund(stock(123)), ["borrows", 123]],
    ["a fund of funds", fund(stock(97, "US0000000003", { issuer: "RF" })), ["funds"]],
    ["too little matched", fund(stock(79.9)), ["match", 79]],
    ["no stocks", fund(), ["no-stocks"]],
  ])("rules out %s", (_, example, expected) => expect(whyNoScore(example)).toEqual(expected));

  it.each([
    ["an index fund with a few futures", fund(stock(97), contract("FUT", 3))],
    ["a fund matched at exactly the minimum", fund(stock(80))],
    ["protection against exchange rates", fund(stock(98), contract("FWD", 95, { market: "DFE" }))],
    ["a covered call on stocks the fund owns", fund(stock(100), contract("OPT", 0, { side: "Written", option: "Call" }))],
    ["a small contract written in yen", fund(stock(99), contract("FUT", 155, { currency: "JPY" }))],
  ])("allows %s", (_, example) => expect(whyNoScore(example)).toBeNull());

  it("doesn't count a cash account as stock", () => {
    const cash = stock(18, "US74350P6916", { name: "ProShares GENIUS Money Market ETF", issuer: "RF" });
    expect(measure(fund(stock(38), cash)).stocks).toBe(38);
  });

  it("reads the size of a swap from a filing, not its small market value", () => {
    const [swap] = parseHoldings(`<invstOrSec><name>N/A</name><title>Total Return Swap</title>
      <pctVal>2.29</pctVal><assetCat>DE</assetCat><issuerConditional desc="Swap" issuerCat="OTHER"/>
      <derivativeInfo><swapDeriv derivCat="SWP"><notionalAmt>10572460016.64</notionalAmt> <curCd>USD</curCd>
      </swapDeriv></derivativeInfo></invstOrSec>`);
    expect(swap).toMatchObject({
      isin: "",
      weight: 2.29,
      contract: { kind: "SWP", market: "DE", notional: 10572460016.64, currency: "USD" },
    });
  });
});

// The data that ships with the site.
describe("the real funds", () => {
  const { funds, unavailable } = JSON.parse(readFileSync("data/index.json", "utf8"));

  it.each(["TQQQ", "SQQQ", "QLD", "SSO", "UPRO", "SOXL", "SPXL", "SPUU", "SH"])("gives no score for %s", async (ticker) => {
    expect(unavailable[ticker][0]).toBe("contracts");
    await expect(compareFunds(ticker, "QQQ")).rejects.toMatchObject({
      kind: "not_covered",
      message: expect.stringMatching(/contracts, such as swaps and futures/),
    });
  });

  it("scores covered-call funds on the stocks they own, and says what the score leaves out", async () => {
    const qyld = await compareFunds("QYLD", "QQQ");
    expect(qyld.weightedOverlap).toBeGreaterThan(90);
    expect(qyld.notices.join(" ")).toMatch(/QYLD also sells call options/);
    const jepq = await compareFunds("JEPQ", "QQQ");
    expect(jepq.notices.join(" ")).toMatch(/only match 82% of JEPQ.*15% of JEPQ is in notes/);
  });

  it("matches at least 80% of every fund it scores", () => {
    const low = Object.keys(funds).filter((ticker) => {
      const { holdings } = JSON.parse(readFileSync(`data/funds/etf-${ticker}.json`, "utf8"));
      return holdings.reduce((sum: number, [, weight]: [string, number]) => sum + Math.max(0, weight), 0) < 79.999;
    });
    expect(low).toEqual([]);
  });
});
