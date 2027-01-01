import { beforeEach, describe, expect, it, vi } from "vitest";

// A tiny made-up data folder.
const fund = (ticker: string, date: string, holdings: unknown[], extra = {}) => ({
  ticker,
  name: `${ticker} Fund`,
  date,
  filed: "2026-11-27",
  source: "https://www.sec.gov/example",
  total: 100,
  inFunds: 0,
  unreadable: 0,
  holdings,
  ...extra,
});

const files: Record<string, unknown> = {
  "index.json": {
    funds: { AAA: "AAA Fund", BBB: "BBB Fund", BAD: "Bad Fund" },
    unavailable: { TINY: "small", COIN: "no-filing", BOND: "bonds", LEV: ["contracts", 38, 262], INV: ["contracts", 0, 300], THIN: ["match", 57] },
    companies: { ACME: "Acme Corp" },
  },
  "securities.json": {
    industries: ["Technology"],
    table: { US1: ["One Inc", "ONE", 0], US2: ["Two Ltd", "", -1] },
  },
  "funds/etf-AAA.json": fund("AAA", "2026-09-30", [["US1", 60], ["US2", 40]]),
  "funds/etf-BBB.json": fund("BBB", "2026-10-30", [["US1", 25], ["US2", 20]], { inFunds: 30 }),
  "funds/etf-BAD.json": { ticker: "BAD", holdings: [["US1", "lots"]] },
};
const readFile = vi.fn(async (path: string) => {
  const key = path.replaceAll("\\", "/").split("/data/")[1];
  if (!(key in files)) throw new Error(`no such file ${key}`);
  return JSON.stringify(files[key]);
});
vi.mock("node:fs/promises", () => ({ readFile, default: { readFile } }));

beforeEach(() => {
  vi.resetModules();
  readFile.mockClear();
});

const load = () => import("@/lib/fund-data");

describe("getEtfProfile", () => {
  it("returns the fund with its real holdings date and industries", async () => {
    const { getEtfProfile } = await load();
    await expect(getEtfProfile(" aaa ")).resolves.toMatchObject({
      ticker: "AAA",
      date: "2026-09-30",
      holdings: [
        { id: "US1", symbol: "ONE", description: "One Inc", weight: 60 },
        { id: "US2", symbol: "", description: "Two Ltd", weight: 40 },
      ],
      sectors: { Technology: 60, "Not classified": 40 },
    });
  });

  it.each([
    ["ZZZZ", "unknown_ticker", /only cover ETFs listed in the US/],
    ["ACME", "not_an_etf", /Acme Corp/],
    ["ABCDX", "not_an_etf", /mutual fund/],
    ["TINY", "not_covered", /\$100 million/],
    ["COIN", "not_covered", /gold, oil or crypto/],
    ["BOND", "not_covered", /bonds/],
    ["LEV", "not_covered", /owns stocks worth 38% of its value, plus contracts.*worth 262%.*misleading/],
    ["INV", "not_covered", /doesn't own stocks.*worth 300%/],
    ["THIN", "not_covered", /only match 57%.*Below 80%/],
    ["BAD", "bad_data", /damaged/],
    ["../index", "invalid_ticker", /Choose a fund from the list/],
    ["XEQT.TO", "invalid_ticker", /trades in Canada/],
    ["constructor", "invalid_ticker", /Choose a fund from the list/],
    ["TOSTRING", "unknown_ticker", /couldn't find/],
  ])("explains what is wrong with %s", async (ticker, kind, message) => {
    const { getEtfProfile } = await load();
    await expect(getEtfProfile(ticker)).rejects.toMatchObject({
      kind,
      message: expect.stringMatching(message),
    });
  });

  it("does not remember a failed read", async () => {
    const { getEtfProfile } = await load();
    readFile.mockRejectedValueOnce(new Error("disk hiccup"));
    await expect(getEtfProfile("AAA")).rejects.toThrow("disk hiccup");
    await expect(getEtfProfile("AAA")).resolves.toMatchObject({ ticker: "AAA" });
  });
});

describe("POST /api/overlap", () => {
  const post = async (body: string, visitor = "1.1.1.1") => {
    const { POST } = await import("@/app/api/overlap/route");
    const { NextRequest } = await import("next/server");
    const response = await POST(
      new NextRequest("http://localhost/api/overlap", {
        method: "POST",
        body,
        headers: { "x-forwarded-for": visitor },
      })
    );
    return { status: response.status, headers: response.headers, body: await response.json() };
  };
  const pair = (tickerA: unknown, tickerB: unknown) => JSON.stringify({ tickerA, tickerB });

  it("compares two funds and warns about dates, gaps and funds of funds", async () => {
    const { status, body } = await post(pair("aaa", "BBB"));
    expect(status).toBe(200);
    expect(body.weightedOverlap).toBe(45);
    expect(body.funds.map((f: { date: string }) => f.date)).toEqual(["2026-09-30", "2026-10-30"]);
    expect(body.notices).toHaveLength(3);
    expect(body.notices.join(" ")).toMatch(/different days.*only match 45% of BBB.*30% of its money/);
  });

  it.each([
    ["not json", "nonsense", 400],
    ["a missing ticker", pair("AAA", undefined), 400],
    ["a ticker that isn't text", pair("AAA", 7), 400],
    ["an empty body", "null", 400],
    ["the same fund twice", pair("AAA", "aaa"), 400],
    ["an unknown ticker", pair("AAA", "ZZZZ"), 404],
    ["a company", pair("AAA", "ACME"), 422],
  ])("rejects %s", async (_, body, expected) => {
    const response = await post(body);
    expect(response.status).toBe(expected);
    expect(response.body.error).toBeTruthy();
  });

  it("slows down one visitor without affecting another", async () => {
    for (let i = 0; i < 30; i++) expect((await post(pair("AAA", "BBB"))).status).toBe(200);
    const blocked = await post(pair("AAA", "BBB"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await post(pair("AAA", "BBB"), "2.2.2.2")).status).toBe(200);
  });
});
