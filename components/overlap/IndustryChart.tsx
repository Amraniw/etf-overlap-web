"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { UNCLASSIFIED } from "@/lib/analysis";
import type { SectorComparisonRow } from "@/lib/types";

interface IndustryChartProps {
  tickerA: string;
  tickerB: string;
  sectors: SectorComparisonRow[];
  // Why there is nothing to compare, when there isn't.
  problem: string | null;
}

type Order = "size" | "gap";

const ORDERS: Array<{ value: Order; label: string }> = [
  { value: "size", label: "Largest" },
  { value: "gap", label: "Biggest gap" },
];

// Below this both funds would read 0.0%.
const SMALLEST_SHOWN = 0.05;

const percent = (value: number) => `${value.toFixed(1)}%`;

function sortRows(rows: SectorComparisonRow[], order: Order) {
  const rank = (row: SectorComparisonRow) =>
    order === "gap" ? row.difference : Math.max(row.weightA, row.weightB);
  return [...rows].sort((a, b) => {
    // Not an industry, so it never leads.
    if (a.sector === UNCLASSIFIED) return 1;
    if (b.sector === UNCLASSIFIED) return -1;
    return rank(b) - rank(a);
  });
}

export default function IndustryChart({ tickerA, tickerB, sectors, problem }: IndustryChartProps) {
  const [order, setOrder] = useState<Order>("size");
  const [chosen, setChosen] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const topsRef = useRef<Map<Element, number> | null>(null);

  function reorder(next: Order) {
    topsRef.current = new Map(
      [...(listRef.current?.children ?? [])].map((row) => [row, row.getBoundingClientRect().top])
    );
    setOrder(next);
  }

  // Slide each row from where it was to its new place.
  useLayoutEffect(() => {
    const tops = topsRef.current;
    topsRef.current = null;
    if (!tops || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [row, top] of tops) {
      const moved = top - row.getBoundingClientRect().top;
      if (moved) {
        row.animate([{ transform: `translateY(${moved}px)` }, { transform: "none" }], {
          duration: 500,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        });
      }
    }
  }, [order]);

  const rows = sortRows(
    sectors.filter((row) => Math.max(row.weightA, row.weightB) >= SMALLEST_SHOWN),
    order
  );
  const scale = rows.reduce((max, row) => Math.max(max, row.weightA, row.weightB), 0);
  const selected = rows.find((row) => row.sector === chosen) ?? rows[0];
  // A mouse previews an industry by pointing at it; a click or tap keeps it.
  const active = rows.find((row) => row.sector === hovered) ?? selected;

  if (!active) {
    return (
      <section>
        <h2 className="type-title text-2xl sm:text-3xl">Industry mix</h2>
        <p className="mt-3 max-w-[44rem] text-base leading-relaxed text-muted">
          {problem ?? "No industry data available for these funds."}
        </p>
      </section>
    );
  }

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h2 className="type-title text-2xl sm:text-3xl">Industry mix</h2>
          <p className="mt-3 max-w-[40rem] text-base text-muted">
            How much of each fund sits in every industry. Choose one to see the companies behind it.
          </p>
        </div>
        <div role="group" aria-label="Order industries by" className="flex rounded-full bg-ground p-1">
          {ORDERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={order === value}
              onClick={() => reorder(value)}
              className="cursor-pointer rounded-full px-4 py-2 text-sm font-medium text-muted transition-colors duration-200 hover:text-ink aria-pressed:bg-ink aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid items-start gap-x-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <div
            className="flex justify-end gap-3 pb-3 pr-3 text-sm font-medium sm:pr-4"
            aria-hidden="true"
          >
            {[
              [tickerA, "bg-fund-a"],
              [tickerB, "bg-fund-b"],
            ].map(([ticker, color]) => (
              <span key={ticker} className="flex w-16 items-center justify-end gap-1.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />
                {ticker}
              </span>
            ))}
          </div>

          <ul ref={listRef} onPointerLeave={() => setHovered(null)}>
            {rows.map((row) => {
              const isSelected = row.sector === selected.sector;
              const isActive = row.sector === active.sector;
              return (
                <li key={row.sector}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setChosen(row.sector)}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setHovered(row.sector);
                    }}
                    className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 rounded-2xl px-3 py-3 text-left transition-colors duration-200 focus-visible:outline-offset-0 sm:px-4 md:grid-cols-[11rem_minmax(0,1fr)_auto] ${
                      isActive ? "bg-ground" : ""
                    }`}
                  >
                    <span className="col-span-2 text-base font-semibold leading-tight min-[24rem]:col-span-1">{row.sector}</span>
                    <span
                      className="flex flex-col gap-0.5 min-[24rem]:order-last min-[24rem]:col-span-2 md:order-none md:col-span-1"
                      aria-hidden="true"
                    >
                      {[
                        [row.weightA, "bg-fund-a"],
                        [row.weightB, "bg-fund-b"],
                      ].map(([weight, color]) => (
                        <span
                          key={color}
                          className={`h-2 rounded-r transition-[width] duration-500 ease-settle ${color}`}
                          style={{
                            width: `${(Math.max(0, Number(weight)) / scale) * 100}%`,
                            minWidth: Number(weight) > 0 ? 2 : 0,
                          }}
                        />
                      ))}
                    </span>
                    <span className="flex gap-3 text-right text-sm tabular-nums">
                      <span className="w-16">
                        <span className="sr-only">{tickerA} </span>
                        {percent(row.weightA)}
                      </span>
                      <span className="w-16">
                        <span className="sr-only">{tickerB} </span>
                        {percent(row.weightB)}
                      </span>
                    </span>
                  </button>
                  {/* On small screens the details open under the industry itself. */}
                  {isSelected && (
                    <div className="px-3 pb-6 pt-3 sm:px-4 lg:hidden">
                      <IndustryDetails row={row} tickerA={tickerA} tickerB={tickerB} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div
          aria-live="polite"
          className="sticky top-8 hidden min-h-[27rem] rounded-3xl bg-ground p-7 lg:block"
        >
          <h3 className="type-title text-xl">{active.sector}</h3>
          <div className="mt-3">
            <IndustryDetails row={active} tickerA={tickerA} tickerB={tickerB} />
          </div>
        </div>
      </div>

      <p className="mt-8 max-w-[44rem] text-sm leading-relaxed text-muted">
        These groups come from SEC industry codes, so they differ from the sectors on a fund&apos;s
        own website. Visa, for example, counts as business services.
      </p>
    </section>
  );
}

interface IndustryDetailsProps {
  row: SectorComparisonRow;
  tickerA: string;
  tickerB: string;
}

function IndustryDetails({ row, tickerA, tickerB }: IndustryDetailsProps) {
  const [more, less] = row.weightA >= row.weightB ? [tickerA, tickerB] : [tickerB, tickerA];

  return (
    <>
      <p className="text-base leading-relaxed text-muted">
        {row.sector === UNCLASSIFIED
          ? "The SEC has no industry code for these holdings. Most are companies listed outside the US."
          : row.difference < SMALLEST_SHOWN
            ? `${tickerA} and ${tickerB} hold about the same share here.`
            : `${more} holds ${row.difference.toFixed(1)} points more here than ${less}.`}
      </p>
      <table className="mt-5 w-full text-sm tabular-nums">
        <caption className="sr-only">Largest holdings in {row.sector}</caption>
        <thead className="text-muted">
          <tr>
            <th scope="col" className="pb-2 text-left font-medium">Largest holdings</th>
            <th scope="col" className="pb-2 pl-3 text-right font-medium">{tickerA}</th>
            <th scope="col" className="pb-2 pl-3 text-right font-medium">{tickerB}</th>
          </tr>
        </thead>
        <tbody>
          {row.largest.map((holding) => (
            <tr key={holding.id} className="border-t border-line">
              <th scope="row" className="py-2.5 text-left font-semibold leading-snug">
                {holding.description}
              </th>
              <td className="py-2.5 pl-3 text-right align-top text-muted">{percentOrNone(holding.weightA)}</td>
              <td className="py-2.5 pl-3 text-right align-top text-muted">{percentOrNone(holding.weightB)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// Two decimals, like the holdings table above it.
const percentOrNone = (value: number) => (value > 0 ? `${value.toFixed(2)}%` : "None");
