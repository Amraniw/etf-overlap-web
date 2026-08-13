"use client";

import { useState } from "react";
import type { OverlapResult } from "@/lib/types";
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
        // Temporary placeholder — replaced by OverlapSummary / SharedHoldingsTable /
        // SectorComparisonView / InsightsList once those results components are built.
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
          <p className="text-sm font-medium text-muted-foreground">
            {result.tickerA} vs {result.tickerB}
          </p>
          <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground">
            {result.weightedOverlap.toFixed(1)}%
            <span className="ml-2 text-base font-medium text-muted-foreground">
              weighted overlap
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
