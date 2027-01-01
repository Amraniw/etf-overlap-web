import { cache } from "react";
import { compareFunds } from "@/lib/compare";
import { FundError } from "@/lib/fund-data";
import { parsePair } from "@/lib/pair";
import type { OverlapResult } from "@/lib/types";

type Loaded =
  | { kind: "result"; result: OverlapResult }
  // The address makes sense, but we can't compare those funds.
  | { kind: "problem"; message: string }
  | { kind: "not-a-pair" };

// Cached for one request, so the page and its description share the work.
export const loadPair = cache(async (slug: string): Promise<Loaded> => {
  const pair = parsePair(slug);
  if (!pair) return { kind: "not-a-pair" };
  try {
    return { kind: "result", result: await compareFunds(...pair) };
  } catch (error) {
    if (!(error instanceof FundError)) throw error;
    if (error.kind === "bad_data") console.error("Damaged fund data:", error.ticker);
    return { kind: "problem", message: error.message };
  }
});
