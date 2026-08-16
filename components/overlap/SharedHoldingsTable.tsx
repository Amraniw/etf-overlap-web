import { motion } from "framer-motion";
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
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Holdings
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-foreground">
            Top shared holdings
          </h2>
        </div>
        {topHoldings.length > 0 && (
          <span className="text-xs font-medium text-muted-foreground">
            Showing {topHoldings.length} of {holdings.length}
          </span>
        )}
      </div>

      {topHoldings.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          {tickerA} and {tickerB} have no overlapping holdings.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-3 pr-3 font-medium">
                  Holding
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  {tickerA}
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  {tickerB}
                </th>
                <th scope="col" className="py-3 pl-3 text-right font-medium">
                  Shared
                </th>
              </tr>
            </thead>
            <tbody>
              {topHoldings.map((holding, index) => {
                const barWidth =
                  maxSharedWeight > 0
                    ? Math.max(4, (holding.sharedWeight / maxSharedWeight) * 100)
                    : 0;

                return (
                  <tr
                    key={holding.symbol}
                    className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover/60"
                  >
                    <td className="py-4 pr-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">
                          {holding.symbol}
                        </span>
                        <span className="mt-0.5 max-w-[220px] truncate text-xs text-muted-foreground">
                          {holding.description}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 text-right text-sm tabular-nums text-foreground">
                      {holding.weightA.toFixed(2)}%
                    </td>
                    <td className="px-3 py-4 text-right text-sm tabular-nums text-foreground">
                      {holding.weightB.toFixed(2)}%
                    </td>
                    <td className="py-4 pl-3">
                      <div className="flex items-center justify-end gap-3">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border sm:w-24">
                          <motion.div
                            className="h-full rounded-full bg-accent"
                            initial={{ width: 0 }}
                            animate={{ width: `${barWidth}%` }}
                            transition={{
                              duration: 0.6,
                              delay: 0.15 + index * 0.04,
                              ease: [0.16, 1, 0.3, 1],
                            }}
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
    </div>
  );
}
