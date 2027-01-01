"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { SharedHolding } from "@/lib/types";

interface SharedHoldingsTableProps {
  tickerA: string;
  tickerB: string;
  holdings: SharedHolding[];
  // How many holdings the two funds share in all; `holdings` may be a subset.
  total: number;
  // Fetches the holdings left out of a very large list. Returns what went
  // wrong, if anything. Without it the list can't be explored.
  loadAll?: () => Promise<string | null>;
}

const FIRST_ROWS = 10;
// Two world funds can share thousands of holdings, more than a phone can draw
// at once.
const MORE_ROWS = 1000;

const count = (value: number) => value.toLocaleString("en-US");
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export default function SharedHoldingsTable({
  tickerA,
  tickerB,
  holdings,
  total,
  loadAll,
}: SharedHoldingsTableProps) {
  const searchId = useId();
  const tableId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(FIRST_ROWS);
  const [isLoading, setIsLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...holdings].sort((a, b) => b.sharedWeight - a.sharedWeight),
    [holdings]
  );
  const wanted = plain(query);
  const found = wanted
    ? sorted.filter(
        ({ symbol, description }) =>
          ` ${plain(description)}`.includes(` ${wanted}`) || plain(symbol).startsWith(wanted)
      )
    : sorted;
  const topHoldings = found.slice(0, limit);
  const isComplete = holdings.length === total;
  // The example only comes with its first few rows.
  const canExplore = total > FIRST_ROWS && (isComplete || Boolean(loadAll));
  const hidden = (wanted ? found.length : total) - topHoldings.length;
  const all = hidden + topHoldings.length;

  async function complete(): Promise<boolean> {
    if (isComplete || !loadAll) return true;
    if (isLoading) return false;
    setIsLoading(true);
    const message = await loadAll();
    setIsLoading(false);
    setProblem(message);
    return message === null;
  }

  async function toggle() {
    if (hidden === 0) {
      setLimit(FIRST_ROWS);
      // The button was at the end of a long list that is now gone.
      sectionRef.current?.scrollIntoView({ behavior: "instant" });
    } else if (await complete()) {
      setLimit(limit === FIRST_ROWS ? MORE_ROWS : limit + MORE_ROWS);
    }
  }

  const maxSharedWeight = sorted.slice(0, 1).reduce(
    (max, holding) => Math.max(max, holding.sharedWeight),
    0
  );

  return (
    <section ref={sectionRef} className="scroll-mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="type-title text-2xl sm:text-3xl">Shared holdings</h2>
        {total > 0 && (
          <p role="status" className="text-base text-muted">
            {isLoading
              ? "Loading every shared holding…"
              : wanted
              ? `${count(found.length)} of ${count(total)} match`
              : `Showing ${count(topHoldings.length)} of ${count(total)}`}
          </p>
        )}
      </div>

      {canExplore && (
        <div className="relative mt-6 max-w-[28rem]">
          <label htmlFor={searchId} className="sr-only">
            Search shared holdings
          </label>
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <input
            id={searchId}
            type="search"
            value={query}
            onFocus={() => void complete()}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder="Find a company or ticker"
            className="h-12 w-full rounded-full bg-ground pl-12 pr-5 text-base placeholder:text-muted"
          />
        </div>
      )}

      {total === 0 ? (
        <p className="mt-8 text-base text-muted">
          {tickerA} and {tickerB} have no overlapping holdings.
        </p>
      ) : found.length === 0 && !isComplete ? null : found.length === 0 ? (
        <p className="mt-8 text-base text-muted">
          {tickerA} and {tickerB} don&apos;t share a holding called “{query.trim()}”.
        </p>
      ) : (
        <div id={tableId} className="mt-8 overflow-x-auto" tabIndex={0} role="group" aria-label="Shared holdings">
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

      {problem && (
        <p role="alert" className="mt-6 text-base font-medium text-danger">
          {problem}
        </p>
      )}

      {canExplore && (hidden > 0 || (!wanted && limit > FIRST_ROWS)) && (
        <button
          type="button"
          aria-controls={tableId}
          aria-expanded={limit > FIRST_ROWS}
          onClick={() => void toggle()}
          aria-disabled={isLoading}
          className="mt-6 cursor-pointer rounded-full bg-ground px-5 py-3 text-base font-medium transition-colors duration-200 hover:bg-line"
        >
          {hidden === 0
            ? "Show fewer"
            : all <= MORE_ROWS
              ? `Show all ${count(all)}`
              : `Show ${count(Math.min(MORE_ROWS, hidden))} more`}
        </button>
      )}
    </section>
  );
}
