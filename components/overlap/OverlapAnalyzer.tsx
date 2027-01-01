"use client";

import { useState, type ReactNode } from "react";
import type { OverlapResult } from "@/lib/types";
import DataNotes from "./DataNotes";
import ExampleResult, { type ExampleData } from "./ExampleResult";
import InsightsList from "./InsightsList";
import MeetingLight from "./MeetingLight";
import OverlapSummary from "./OverlapSummary";
import SectorComparisonChart from "./SectorComparisonChart";
import SectorComparisonView from "./SectorComparisonView";
import SharedHoldingsTable from "./SharedHoldingsTable";
import TickerForm from "./TickerForm";

type Status = "idle" | "loading" | "success" | "error";

const REQUEST_TIMEOUT_MS = 20_000;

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

  async function handleSubmit(tickerA: string, tickerB: string) {
    setStatus("loading");
    setErrorMessage(null);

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
            <TickerForm onSubmit={handleSubmit} isLoading={isLoading} />
            {status === "error" && errorMessage && (
              <p
                role="alert"
                className="mx-auto mt-4 w-fit max-w-2xl rounded-2xl bg-surface px-5 py-3 text-base font-medium text-danger"
              >
                {errorMessage}
              </p>
            )}
          </div>
        </section>
      </div>

      <div className="relative mx-auto -mt-28 w-full max-w-[84rem] px-3 sm:px-10">
        <div
          aria-busy={isLoading}
          className={`flex flex-col gap-16 rounded-[1.75rem] bg-surface px-5 py-8 shadow-sheet transition-opacity duration-300 sm:gap-24 sm:p-12 lg:p-16 ${
            isLoading ? "[&>*]:opacity-40" : ""
          }`}
        >
          {result && status !== "error" ? (
            <>
              <OverlapSummary
                key={`${result.tickerA}-${result.tickerB}`}
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                weightedOverlap={result.weightedOverlap}
                sharedCount={result.sharedHoldings.length}
              />
              <DataNotes funds={result.funds} notices={result.notices} />
              <SharedHoldingsTable
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                holdings={result.sharedHoldings}
                total={result.sharedHoldings.length}
              />
              <SectorComparisonChart
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                sectors={result.sectorComparison}
              />
              <SectorComparisonView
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
