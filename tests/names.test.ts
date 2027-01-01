import { describe, expect, it } from "vitest";
import { companyName, fundName } from "../scripts/sec/names.mjs";

describe("company names", () => {
  it.each([
    ["APPLE INC", "Apple"],
    ["Apple Inc.", "Apple"],
    ["AMAZON.COM INC", "Amazon"],
    ["NVIDIA Corp", "NVIDIA"],
    ["BERKSHIRE HATHAWAY INC", "Berkshire Hathaway"],
    ["BERKSHIRE HATHAWAY INC CLASS B", "Berkshire Hathaway"],
    ["Coca-Cola Co/The", "Coca-Cola"],
    ["Huntington Bancshares Inc/OH", "Huntington Bancshares"],
    ["JPMorgan Chase & Co", "JPMorgan Chase"],
    ["PROCTER & GAMBLE CO", "Procter & Gamble"],
    ["BANK OF NEW YORK MELLON CORP", "Bank of New York Mellon"],
    ["MCDONALD'S CORP", "McDonald's"],
    ["AECOM", "AECOM"],
    ["3M Co", "3M"],
    ["AT&T INC", "AT&T"],
    ["Southern Co/The", "Southern Co"],
  ])("writes %s as %s", (raw, expected) => expect(companyName(raw)).toBe(expected));
});

describe("fund names", () => {
  it.each([
    ["VANGUARD 500 INDEX FUND", "Vanguard 500 Index Fund"],
    ["SPDR S&P 500 ETF TRUST", "SPDR S&P 500 ETF Trust"],
    ["JPMORGAN BETABUILDERS U.S. EQUITY ETF", "JPMorgan BetaBuilders U.S. Equity ETF"],
    ["VANGUARD FTSE ALL-WORLD EX-US INDEX FUND", "Vanguard FTSE All-World ex-US Index Fund"],
    ["Invesco QQQ Trust, Series 1", "Invesco QQQ Trust"],
    ["Technology Select Sector SPDR(R) ETF", "Technology Select Sector SPDR ETF"],
    ["iShares Core S&P 500 ETF", "iShares Core S&P 500 ETF"],
  ])("writes %s as %s", (raw, expected) => expect(fundName(raw)).toBe(expected));
});
