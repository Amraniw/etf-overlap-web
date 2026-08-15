import type { SharedHolding } from "@/lib/types";

interface SharedHoldingsTableProps {
  tickerA: string;
  tickerB: string;
  holdings: SharedHolding[];
}

const MAX_ROWS = 10;

export default function SharedHoldingsTable({
  tickerA,
  tickerB,
  holdings,
}: SharedHoldingsTableProps) {
  const topHoldings = [...holdings]
    .sort((a, b) => b.sharedWeight - a.sharedWeight)
    .slice(0, MAX_ROWS);

  const maxSharedWeight = topHoldings.reduce(
    (max, holding) => Math.max(max, holding.sharedWeight),
    0
  );

  return (
    <section className="rounded-2xl border border-border bg-surface shadow-lg">
      <div className="flex flex-col gap-1 border-b border-border px-6 py-5 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Top shared holdings</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Ranked by shared weight between {tickerA} and {tickerB}
          </p>
        </div>
        {topHoldings.length > 0 && (
          <span className="text-xs font-medium text-muted-foreground">
            Showing {topHoldings.length} of {holdings.length}
          </span>
        )}
      </div>

      {topHoldings.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          {tickerA} and {tickerB} have no overlapping holdings.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-3 pl-6 pr-3 font-medium">
                  Holding
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  {tickerA}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  {tickerB}
                </th>
                <th scope="col" className="py-3 pl-3 pr-6 text-right font-medium">
                  Shared
                </th>
              </tr>
            </thead>
            <tbody>
              {topHoldings.map((holding) => {
                const barWidth =
                  maxSharedWeight > 0
                    ? Math.max(4, (holding.sharedWeight / maxSharedWeight) * 100)
                    : 0;

                return (
                  <tr
                    key={holding.symbol}
                    className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover"
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">
                          {holding.symbol}
                        </span>
                        <span className="mt-0.5 max-w-[220px] truncate text-xs text-muted-foreground">
                          {holding.description}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right text-sm tabular-nums text-foreground">
                      {holding.weightA.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3.5 text-right text-sm tabular-nums text-foreground">
                      {holding.weightB.toFixed(2)}%
                    </td>
                    <td className="py-3.5 pl-3 pr-6">
                      <div className="flex items-center justify-end gap-3">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border sm:w-24">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="w-14 text-right text-sm font-semibold tabular-nums text-foreground">
                          {holding.sharedWeight.toFixed(2)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
