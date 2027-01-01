import { formatDate } from "@/lib/notices";
import type { SharedHolding } from "@/lib/types";
import OverlapSummary from "./OverlapSummary";
import SharedHoldingsTable from "./SharedHoldingsTable";

export interface ExampleData {
  tickerA: string;
  tickerB: string;
  weightedOverlap: number;
  sharedCount: number;
  takeaway: string[];
  topHoldings: SharedHolding[];
  date: string;
}

// A real comparison worked out when the site is built, shown until the visitor
// runs their own.
export default function ExampleResult({
  tickerA,
  tickerB,
  weightedOverlap,
  sharedCount,
  takeaway,
  topHoldings,
  date,
}: ExampleData) {
  return (
    <>
      <OverlapSummary
        tickerA={tickerA}
        tickerB={tickerB}
        weightedOverlap={weightedOverlap}
        sharedCount={sharedCount}
        takeaway={takeaway}
        note={`Example, using holdings from ${formatDate(date)}`}
      />
      <SharedHoldingsTable
        tickerA={tickerA}
        tickerB={tickerB}
        holdings={topHoldings}
        total={sharedCount}
      />
    </>
  );
}
