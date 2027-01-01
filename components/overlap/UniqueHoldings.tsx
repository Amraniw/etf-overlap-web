import type { UniqueHoldings as Unique } from "@/lib/types";

interface UniqueHoldingsProps {
  tickers: [string, string];
  unique: [Unique, Unique];
}

const DOTS = ["bg-fund-a", "bg-fund-b"];

// The other side of the overlap: what each fund adds that the other lacks.
export default function UniqueHoldings({ tickers, unique }: UniqueHoldingsProps) {
  return (
    <section>
      <h2 className="type-title text-2xl sm:text-3xl">Only in one fund</h2>
      <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {unique.map(({ count, weight, largest }, index) => {
          const ticker = tickers[index];
          const other = tickers[1 - index];
          return (
            <div key={ticker}>
              <h3 className="flex items-center gap-2.5 text-lg font-semibold">
                <span className={`size-2.5 rounded-full ${DOTS[index]}`} aria-hidden="true" />
                Only in {ticker}
              </h3>
              <p className="mt-2 text-base leading-relaxed text-muted">
                {count === 0
                  ? `${other} holds everything ${ticker} does.`
                  : `${count.toLocaleString("en-US")} ${count === 1 ? "holding" : "holdings"}, making up ${formatShare(weight)} of ${ticker}.${
                      count > largest.length ? ` These are the ${largest.length} largest.` : ""
                    }`}
              </p>
              {largest.length > 0 && (
                <table className="mt-4 w-full text-base tabular-nums">
                  <caption className="sr-only">Largest holdings only in {ticker}</caption>
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Holding</th>
                      <th scope="col">Share of {ticker}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {largest.map((holding) => (
                      <tr key={holding.id} className="border-t border-line">
                        <th scope="row" className="py-3.5 pr-4 text-left font-semibold leading-snug">
                          {holding.description}
                          {holding.symbol && (
                            <span className="ml-2 text-sm font-normal text-muted">{holding.symbol}</span>
                          )}
                        </th>
                        <td className="py-3.5 text-right align-top font-semibold">{holding.weight.toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

const formatShare = (weight: number) => (weight < 0.1 ? "less than 0.1%" : `${weight.toFixed(1)}%`);
