import { describe, expect, it } from "vitest";
import { industryProblem } from "@/lib/analysis";
import { compareFunds } from "@/lib/compare";
import type { EtfProfile } from "@/lib/types";

const fund = (ticker: string, unknown: number) =>
  ({ ticker, sectors: { Energy: 100 - unknown, "Not classified": unknown } }) as unknown as EtfProfile;

describe("industries with too much unknown", () => {
  it("compares up to a fifth unclassified, and not beyond", () => {
    expect(industryProblem(fund("A", 20), fund("B", 0))).toBeNull();
    expect(industryProblem(fund("A", 21), fund("B", 0))).toMatch(/industry for 21% of A, so/);
    expect(industryProblem(fund("A", 0), fund("B", 65.4))).toMatch(/industry for 65% of B, so/);
  });

  it("hides the chart and any industry claim for VT and VXUS, and says why", async () => {
    const result = await compareFunds("VT", "VXUS");
    expect(result.sectorComparison).toEqual([]);
    expect(result.industryProblem).toMatch(/24% of VT and 65% of VXUS.*listed outside the US/);
    expect(result.takeaway.join(" ")).not.toMatch(/biggest difference/);
  });

  it("keeps the chart for US funds", async () => {
    const result = await compareFunds("SCHD", "QQQ");
    expect(result.industryProblem).toBeNull();
    expect(result.sectorComparison.length).toBeGreaterThan(5);
  });
});
