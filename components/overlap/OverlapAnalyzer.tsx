"use client";

import { useState } from "react";
import Reveal from "@/components/motion/Reveal";
import type { OverlapResult } from "@/lib/types";
import InsightsList from "./InsightsList";
import OverlapSummary from "./OverlapSummary";
import SectorComparisonChart from "./SectorComparisonChart";
import SectorComparisonView from "./SectorComparisonView";
import SharedHoldingsTable from "./SharedHoldingsTable";
import TickerForm from "./TickerForm";

type Status = "idle" | "loading" | "success" | "error";

interface ApiErrorBody {
  error?: string;
}

export default function OverlapAnalyzer() {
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
    } catch {
      setStatus("error");
      setErrorMessage("Couldn't reach the server. Check your connection and try again.");
    }
  }

  return (
    <>
      {/* Own grid item alongside the hero headline - see page.tsx */}
      <Reveal delay={0.2} className="flex w-full flex-col gap-4 lg:pt-4">
        <TickerForm onSubmit={handleSubmit} isLoading={status === "loading"} />

        {status === "error" && errorMessage && (
          <div
            role="alert"
            className="border-l-2 border-danger py-1 pl-4 text-sm font-medium text-danger"
          >
            {errorMessage}
          </div>
        )}
      </Reveal>

      {status === "success" && result && (
        // lg:col-span-2 spans both hero columns, since this is a sibling grid
        // item to the headline/form above, not nested inside either one.
        <div className="flex w-full flex-col gap-16 pt-20 sm:gap-20 sm:pt-24 lg:col-span-2 lg:pt-28">
          <Reveal>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-16">
              <OverlapSummary result={result} />
              <SectorComparisonChart
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                sectors={result.sectorComparison}
              />
            </div>
          </Reveal>

          <Reveal delay={0.05} className="border-t border-border pt-12 sm:pt-16">
            <SharedHoldingsTable
              tickerA={result.tickerA}
              tickerB={result.tickerB}
              holdings={result.sharedHoldings}
            />
          </Reveal>

          <Reveal delay={0.1} className="border-t border-border pt-12 sm:pt-16">
            <SectorComparisonView
              tickerA={result.tickerA}
              tickerB={result.tickerB}
              sectors={result.sectorComparison}
            />
          </Reveal>

          <Reveal
            delay={0.15}
            className="border-t border-border pb-4 pt-12 sm:pt-16"
          >
            <InsightsList insights={result.insights} />
          </Reveal>
        </div>
      )}
    </>
  );
}
