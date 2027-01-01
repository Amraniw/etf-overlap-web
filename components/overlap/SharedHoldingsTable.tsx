import type { SharedHolding } from "@/lib/types";

interface SharedHoldingsTableProps {
  tickerA: string;
  tickerB: string;
  holdings: SharedHolding[];
  // How many holdings the two funds share in all; `holdings` may be a subset.
  total: number;
}

const MAX_ROWS = 10;

export default function SharedHoldingsTable({
  tickerA,
  tickerB,
  holdings,
  total,
}: SharedHoldingsTableProps) {
  const topHoldings = [...holdings]
    .sort((a, b) => b.sharedWeight - a.sharedWeight)
    .slice(0, MAX_ROWS);

  const maxSharedWeight = topHoldings.reduce(
    (max, holding) => Math.max(max, holding.sharedWeight),
    0
  );

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="type-title text-2xl sm:text-3xl">Top shared holdings</h2>
        {topHoldings.length > 0 && (
          <span className="text-base text-muted">
            Showing {topHoldings.length} of {total}
          </span>
        )}
      </div>

      {topHoldings.length === 0 ? (
        <p className="mt-8 text-base text-muted">
          {tickerA} and {tickerB} have no overlapping holdings.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto" tabIndex={0} role="group" aria-label="Top shared holdings">
          <table className="w-full border-collapse text-[0.8125rem] tabular-nums min-[25rem]:text-sm sm:text-base">
            <thead>
              <tr className="text-left text-[0.8125rem] text-muted min-[25rem]:text-sm">
                <th scope="col" className="pb-3 pr-2 min-[25rem]:pr-3 font-medium">
                  Holding
                </th>
                <th scope="col" className="px-1 pb-3 text-right min-[25rem]:px-2 font-medium sm:px-4">
                  {tickerA}
                </th>
                <th scope="col" className="px-1 pb-3 text-right min-[25rem]:px-2 font-medium sm:px-4">
                  {tickerB}
                </th>
                <th scope="col" className="pb-3 pl-1 min-[25rem]:pl-2 text-right font-medium sm:pl-8 md:w-[40%] md:text-left">
                  Shared
                </th>
              </tr>
            </thead>
            <tbody>
              {topHoldings.map((holding) => {
                const barWidth =
                  maxSharedWeight > 0
                    ? Math.max(1, (holding.sharedWeight / maxSharedWeight) * 100)
                    : 0;

                return (
                  <tr key={holding.id} className="border-t border-line transition-colors duration-150 hover:bg-ground">
                    <td className="py-4 pr-2 min-[25rem]:pr-3">
                      {holding.symbol ? (
                        <>
                          <span className="block font-semibold">{holding.symbol}</span>
                          <span className="mt-0.5 block max-w-[5.5rem] min-[25rem]:max-w-[7rem] truncate text-sm text-muted sm:max-w-[16rem]">
                            {holding.description}
                          </span>
                        </>
                      ) : (
                        <span className="block max-w-[5.5rem] min-[25rem]:max-w-[7rem] font-semibold sm:max-w-[16rem]">
                          {holding.description}
                        </span>
                      )}
                    </td>
                    <td className="px-1 py-4 text-right min-[25rem]:px-2 text-muted sm:px-4">
                      {holding.weightA.toFixed(2)}%
                    </td>
                    <td className="px-1 py-4 text-right min-[25rem]:px-2 text-muted sm:px-4">
                      {holding.weightB.toFixed(2)}%
                    </td>
                    <td className="py-4 pl-1 min-[25rem]:pl-2 sm:pl-8">
                      <div className="flex items-center justify-end gap-4">
                        <div className="hidden h-2.5 flex-1 md:block" aria-hidden="true">
                          <div className="h-full rounded-full bg-shared" style={{ width: `${barWidth}%` }} />
                        </div>
                        <span className="text-right font-semibold md:w-16">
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
