import { describe, expect, it } from "vitest";
import { normalizeTicker, tickerProblem } from "@/lib/ticker";

describe("tickerProblem", () => {
  it.each(["SPY", " voo ", "BRK.B", "QQQM"])("accepts %j", (value) => {
    expect(tickerProblem(value)).toBeNull();
  });

  it.each(["XEQT.TO", "xeqt.to", "VFV.TO", "ZSP.NE"])("says %s is Canadian", (value) => {
    expect(tickerProblem(value)).toMatch(/trades in Canada.*listed in the US/);
  });

  it.each([
    ["VUSA.L", /outside the US/],
    ["", /both boxes/],
    ["S&P 500", /Choose a fund from the list/],
    ["vanguard total", /Choose a fund from the list/],
  ])("explains %j", (value, message) => {
    expect(tickerProblem(value)).toMatch(message);
  });
});

describe("normalizeTicker", () => {
  it("writes share classes the SEC's way", () => expect(normalizeTicker("brk.b")).toBe("BRK-B"));
});
