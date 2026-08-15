"use client";

import { useState } from "react";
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
    <div className="flex w-full flex-col gap-6">
      <TickerForm onSubmit={handleSubmit} isLoading={status === "loading"} />

      {status === "error" && errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm font-medium text-danger"
        >
          {errorMessage}
        </div>
      )}

      {status === "success" && result && (
        <>
          <OverlapSummary result={result} />
          <SharedHoldingsTable
            tickerA={result.tickerA}
            tickerB={result.tickerB}
            holdings={result.sharedHoldings}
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
      )}
    </div>
  );
}
