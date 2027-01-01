import { describe, expect, it } from "vitest";
import { getNotices } from "@/lib/notices";
import type { EtfProfile } from "@/lib/types";

const fund = (ticker: string, weight: number, date = "2026-09-30", inFunds = 0): EtfProfile => ({
  ticker,
  name: ticker,
  date,
  source: "",
  total: 100,
  inFunds,
  inNotes: 0,
  sellsCalls: false,
  holdings: [{ id: "US1", symbol: "ONE", description: "One", weight, sector: "Energy" }],
  sectors: {},
});
const now = Date.parse("2027-01-01");

describe("getNotices", () => {
  it("stays quiet for two complete funds from the same day", () => {
    expect(getNotices(fund("A", 99), fund("B", 100), now)).toEqual([]);
  });

  it.each([
    ["different dates", fund("B", 99, "2026-10-31"), /different days: A from September 30, 2026 and B from October 31, 2026/],
    ["missing holdings", fund("B", 80), /only match 80% of B/],
    ["borrowing", fund("B", 123), /add up to 123% of its value/],
    ["funds inside a fund", fund("B", 99, "2026-09-30", 41), /41% of its money in other funds/],
  ])("warns about %s", (_, other, expected) => {
    const notices = getNotices(fund("A", 99), other, now);
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatch(expected);
  });

  it("says when a fund sells calls or holds income notes", () => {
    const calls = getNotices({ ...fund("A", 99), sellsCalls: true }, fund("B", 99), now);
    expect(calls).toEqual([expect.stringMatching(/^A also sells call options.*perform very differently/)]);
    const notes = getNotices(fund("A", 99), { ...fund("B", 99), inNotes: 15.4 }, now);
    expect(notes).toEqual([expect.stringMatching(/^15% of B is in notes/)]);
  });

  it("warns when holdings are old", () => {
    const old = [fund("A", 99, "2026-03-31"), fund("B", 99, "2026-03-31")] as const;
    expect(getNotices(...old, now).join(" ")).toMatch(/A are from March 31, 2026.*out of date/);
  });
});
