import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

const respondWith = (body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("ALPHA_VANTAGE_API_KEY", "test-key");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("getEtfProfile", () => {
  it("does not blame spelling when the provider returns an empty object", async () => {
    respondWith({});
    const { getEtfProfile } = await import("@/lib/etf-api");
    const error = await getEtfProfile("qqq").catch((e: Error) => e);
    expect(error).toMatchObject({ kind: "invalid_ticker", ticker: "QQQ" });
    expect((error as Error).message).toContain("doesn't have holdings for QQQ");
    expect((error as Error).message).not.toMatch(/spelling/i);
  });

  it("reports the daily limit without passing on the API key", async () => {
    respondWith({ Information: "We have detected your API key as test-key ... 25 requests per day." });
    const { getEtfProfile } = await import("@/lib/etf-api");
    const error = await getEtfProfile("SPY").catch((e: Error) => e);
    expect(error).toMatchObject({ kind: "rate_limited" });
    expect((error as Error).message).not.toContain("test-key");
  });

  it("returns the parsed fund on success", async () => {
    respondWith({
      holdings: [{ symbol: "AAA", description: "Alpha", weight: "1" }],
      sectors: [{ sector: "ENERGY", weight: "1" }],
    });
    const { getEtfProfile } = await import("@/lib/etf-api");
    await expect(getEtfProfile(" test ")).resolves.toEqual({
      ticker: "TEST",
      holdings: [{ symbol: "AAA", description: "Alpha", weight: 100 }],
      sectors: { ENERGY: 100 },
    });
  });
});
