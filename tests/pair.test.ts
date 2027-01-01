import { describe, expect, it } from "vitest";
import { pairFromPath, pairPath, pairTitle, parsePair } from "@/lib/pair";

describe("comparison addresses", () => {
  it("round-trips a pair", () => {
    expect(pairPath("VOO", "VTI")).toBe("/compare/voo-vti");
    expect(pairFromPath("/compare/voo-vti")).toEqual(["VOO", "VTI"]);
  });

  it("accepts capitals and foreign endings, which are explained later", () => {
    expect(parsePair("VOO-VTI")).toEqual(["VOO", "VTI"]);
    expect(parsePair("xeqt.to-spy")).toEqual(["XEQT.TO", "SPY"]);
  });

  it.each(["voo", "voo-", "voo-vti-spy", "", "%", "..%2f..-spy", "averyverylongname-spy"])(
    "rejects %j",
    (slug) => expect(parsePair(slug)).toBeNull()
  );

  it("ignores other pages", () => expect(pairFromPath("/")).toBeNull());

  it("names the page", () => expect(pairTitle("VOO", "VTI", 89.23)).toBe("VOO vs VTI: 89.2% overlap"));
});
