import { describe, expect, it } from "vitest";
import { parseHeader, parseHoldings } from "../scripts/sec/nport.mjs";
import { industryGroup } from "../scripts/sec/industries.mjs";
import { companyKey, isStockLike } from "../scripts/sec/securities.mjs";

// Made-up entries in the N-PORT format, not real filings.
const entry = (inner: string) => `<invstOrSec>${inner}</invstOrSec>`;
const stock = (isin: string, weight = "1.5") =>
  entry(
    `<name>Smith &amp; Co</name><title>SMITH</title><cusip>000000000</cusip>` +
      `<identifiers><isin value="${isin}"/><ticker value="SMTH"/></identifiers>` +
      `<pctVal>${weight}</pctVal><assetCat>EC</assetCat><issuerCat>CORP</issuerCat>`
  );

describe("N-PORT header", () => {
  it("uses the holdings date, not the end of the financial year", () => {
    const header = parseHeader(
      "<regName>Trust</regName><seriesName>N/A</seriesName>" +
        "<repPdEnd>2026-12-31</repPdEnd><repPdDate>2026-09-30</repPdDate><netAssets>12.5</netAssets>"
    );
    expect(header).toEqual({ registrant: "Trust", series: "", date: "2026-09-30", netAssets: 12.5 });
  });
});

describe("N-PORT holdings", () => {
  it("reads IDs, weight and escaped names", () => {
    expect(parseHoldings(stock("US0000000001"))[0]).toMatchObject({
      name: "Smith & Co",
      isin: "US0000000001",
      cusip: "",
      ticker: "SMTH",
      weight: 1.5,
      asset: "EC",
      issuer: "CORP",
    });
  });

  it.each(["", "N/A", "123", "US00000000"])("does not accept %j as an ISIN", (isin) => {
    expect(parseHoldings(stock(isin))[0].isin).toBe("");
  });

  it("does not treat a swap on a stock as owning the stock", () => {
    const swap = entry(
      `<name>N/A</name><title>SWAP</title><cusip>N/A</cusip><pctVal>0.2</pctVal>` +
        `<derivativeInfo><swapDeriv><isin value="US0000000001"/></swapDeriv></derivativeInfo>`
    );
    expect(parseHoldings(swap)[0]).toMatchObject({ isin: "", ticker: "", asset: "DERIVATIVE" });
  });

  it("marks a missing weight instead of counting it as zero", () => {
    expect(parseHoldings(stock("US0000000001", "N/A"))[0].weight).toBeNull();
  });
});

describe("what counts as a holding to match", () => {
  it.each([
    ["a stock", "EC", true],
    ["a preferred share", "EP", true],
    ["a money market fund", "STIV", false],
    ["a bond", "DBT", false],
  ])("decides on %s", (_, asset, expected) => {
    expect(Boolean(isStockLike({ isin: "US0000000001", asset }))).toBe(expected);
  });
});

describe("company matching", () => {
  it.each([
    ["AMAZON COM INC", "Amazon.com, Inc."],
    ["Allstate Corp/The", "ALLSTATE CORP"],
    ["Apple Inc.", "APPLE INC"],
  ])("treats %s and %s as the same company", (a, b) => {
    expect(companyKey(a)).toBe(companyKey(b));
  });

  it("keeps different companies apart", () => {
    expect(companyKey("Taiwan Semiconductor Co Ltd")).not.toBe(
      companyKey("Taiwan Semiconductor Manufacturing Co Ltd")
    );
  });
});

describe("industry groups", () => {
  it.each([
    ["3571", "Technology"],
    ["2834", "Health care"],
    ["6798", "Real estate"],
    ["6331", "Finance"],
    ["5961", "Retail and restaurants"],
    ["4931", "Utilities"],
  ])("puts code %s in %s", (code, group) => expect(industryGroup(code)).toBe(group));

  it("leaves a missing code unclassified", () => expect(industryGroup("")).toBeNull());
});
