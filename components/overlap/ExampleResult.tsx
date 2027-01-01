import type { SharedHolding } from "@/lib/types";
import OverlapSummary from "./OverlapSummary";
import SharedHoldingsTable from "./SharedHoldingsTable";

// A real comparison captured from the app, shown until the visitor runs their
// own. The date is when we retrieved it: Alpha Vantage
// does not say which day the holdings themselves are from.
const TOP_HOLDINGS: SharedHolding[] = [
  { symbol: "AAPL", description: "APPLE INC", weightA: 7.83, weightB: 14.76, sharedWeight: 7.83 },
  { symbol: "NVDA", description: "NVIDIA CORP", weightA: 5.37, weightB: 9.95, sharedWeight: 5.37 },
  { symbol: "MSFT", description: "MICROSOFT CORP", weightA: 5.37, weightB: 10.31, sharedWeight: 5.37 },
  { symbol: "AMZN", description: "AMAZON.COM INC", weightA: 4.18, weightB: 4.49, sharedWeight: 4.18 },
];

export default function ExampleResult() {
  return (
    <>
      <OverlapSummary
        tickerA="SPY"
        tickerB="VUG"
        weightedOverlap={55.5}
        sharedCount={113}
        note="Example, using fund data retrieved on December 31, 2026"
      />
      <SharedHoldingsTable tickerA="SPY" tickerB="VUG" holdings={TOP_HOLDINGS} total={113} />
    </>
  );
}
