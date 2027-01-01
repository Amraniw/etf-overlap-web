"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { OverlapResult } from "@/lib/types";
import DataNotes from "./DataNotes";
import ExampleResult, { type ExampleData } from "./ExampleResult";
import IndustryChart from "./IndustryChart";
import InsightsList from "./InsightsList";
import MeetingLight from "./MeetingLight";
import OverlapSummary from "./OverlapSummary";
import ResultSkeleton from "./ResultSkeleton";
import SharedHoldingsTable from "./SharedHoldingsTable";
import TickerForm from "./TickerForm";

type Status = "idle" | "loading" | "success" | "error";

const REQUEST_TIMEOUT_MS = 20_000;
// Most answers arrive sooner than this. Showing placeholders for a moment would
// only make the page flicker.
const SHOW_PLACEHOLDERS_AFTER_MS = 300;

interface ApiErrorBody {
  error?: string;
}

interface OverlapAnalyzerProps {
  // The opening screen, shown above the form.
  children: ReactNode;
  // A real comparison, shown until the visitor runs their own.
  example: ExampleData;
}

export default function OverlapAnalyzer({ children, example }: OverlapAnalyzerProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<OverlapResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pair, setPair] = useState<[string, string] | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Bring a new result into view and move focus to it, so the answer is the
  // next thing anyone sees, hears or tabs from.
  useEffect(() => {
    if (!result) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    headingRef.current?.focus({ preventScroll: true });
    sheetRef.current?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
  }, [result]);

  async function handleSubmit(tickerA: string, tickerB: string) {
    setStatus("loading");
    setErrorMessage(null);
    setPair([tickerA, tickerB]);
    const slowTimer = setTimeout(() => setIsSlow(true), SHOW_PLACEHOLDERS_AFTER_MS);

    try {
      const response = await fetch("/api/overlap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickerA, tickerB }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      const data = (await response.json()) as OverlapResult | ApiErrorBody;

      if (!response.ok) {
        const message =
          "error" in data && data.error
            ? data.error
            : "Something went wrong while comparing these ETFs.";
        setStatus("error");
        setErrorMessage(message);
        return;
      }

      setResult(data as OverlapResult);
      setStatus("success");
    } catch (error) {
      const timedOut = error instanceof DOMException && error.name === "TimeoutError";
      setStatus("error");
      setErrorMessage(
        timedOut
          ? "This is taking longer than it should. Please try again."
          : "Couldn't reach the server. Check your connection and try again."
      );
    } finally {
      clearTimeout(slowTimer);
      setIsSlow(false);
    }
  }

  const isLoading = status === "loading";
  // The discs rest partly met, draw together while comparing, and settle at
  // the overlap that was measured.
  const meet = isLoading
    ? 1
    : status === "success" && result
      ? Math.min(1, result.weightedOverlap / 100)
      : 0.55;

  return (
    <>
      <div className="on-night relative isolate text-white">
        <MeetingLight meet={meet} anchor="#ticker-fields" heading="#compare-title" />
        {children}
        <section
          id="compare"
          aria-labelledby="compare-title"
          className="flex min-h-[92svh] scroll-mt-0 flex-col justify-center px-5 pb-52 pt-24 sm:px-10"
        >
          <h2
            id="compare-title"
            className="type-hero mx-auto max-w-[18ch] text-center text-4xl sm:text-5xl lg:text-6xl"
          >
            Which two ETFs do you want to compare?
          </h2>
          <div className="mx-auto mt-10 max-w-[60rem] md:mt-12">
            <TickerForm
              onSubmit={handleSubmit}
              isLoading={isLoading}
              serverError={status === "error" ? errorMessage : null}
            />
          </div>
        </section>
      </div>

      <p role="status" className="sr-only">
        {isLoading && pair ? `Comparing ${pair[0]} and ${pair[1]}` : ""}
      </p>
      <div className="relative mx-auto -mt-28 w-full max-w-[84rem] px-3 sm:px-10">
        <div
          ref={sheetRef}
          aria-busy={isLoading}
          className={`flex scroll-mt-4 sm:scroll-mt-8 flex-col gap-16 rounded-[1.75rem] bg-surface px-5 py-8 shadow-sheet transition-opacity duration-300 sm:gap-24 sm:p-12 lg:p-16 ${
            isLoading && !isSlow ? "[&>*]:opacity-40" : ""
          }`}
        >
          {isSlow && pair ? (
            <ResultSkeleton tickerA={pair[0]} tickerB={pair[1]} />
          ) : result && status !== "error" ? (
            <>
              <OverlapSummary
                key={`${result.tickerA}-${result.tickerB}`}
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                weightedOverlap={result.weightedOverlap}
                sharedCount={result.sharedHoldings.length}
                headingRef={headingRef}
              />
              <DataNotes funds={result.funds} notices={result.notices} />
              <SharedHoldingsTable
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                holdings={result.sharedHoldings}
                total={result.sharedHoldings.length}
              />
              <IndustryChart
                key={`industries-${result.tickerA}-${result.tickerB}`}
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                sectors={result.sectorComparison}
              />
              <InsightsList insights={result.insights} />
            </>
          ) : (
            <ExampleResult {...example} />
          )}
        </div>
      </div>
    </>
  );
}
