import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { compareFunds } from "@/lib/compare";
import { POPULAR_PAIRS } from "@/lib/popular-pairs";

describe("the sitemap", () => {
  it("lists the home page and each popular pair once, in full", () => {
    const urls = sitemap().map(({ url }) => url);
    expect(urls).toHaveLength(POPULAR_PAIRS.length + 1);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) expect(url).toMatch(/^https?:\/\/[^/]+(\/compare\/[a-z]+-[a-z]+)?$/);
  });

  it("only lists pairs that work, at their official address", async () => {
    for (const pair of POPULAR_PAIRS) {
      expect([...pair].sort()).toEqual(pair);
      await expect(compareFunds(...pair)).resolves.toBeTruthy();
    }
  });
});
