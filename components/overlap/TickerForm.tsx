"use client";

import { useId, useState, type FormEvent } from "react";

interface TickerFormProps {
  onSubmit: (tickerA: string, tickerB: string) => void;
  isLoading?: boolean;
}

const EXAMPLE_PAIRS: Array<[string, string]> = [
  ["SPY", "QQQ"],
  ["VOO", "VTI"],
  ["ARKK", "QQQ"],
];

const TICKER_PATTERN = /^[A-Za-z]{1,6}$/;

function normalizeTicker(value: string) {
  return value.trim().toUpperCase();
}

export default function TickerForm({ onSubmit, isLoading = false }: TickerFormProps) {
  const [tickerA, setTickerA] = useState("");
  const [tickerB, setTickerB] = useState("");
  const [error, setError] = useState<string | null>(null);

  const idA = useId();
  const idB = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const a = normalizeTicker(tickerA);
    const b = normalizeTicker(tickerB);

    if (!TICKER_PATTERN.test(a) || !TICKER_PATTERN.test(b)) {
      setError("Enter two valid ticker symbols (letters only, up to 6 characters).");
      return;
    }

    if (a === b) {
      setError("Enter two different tickers to compare.");
      return;
    }

    setError(null);
    onSubmit(a, b);
  }

  function applyExample(pair: [string, string]) {
    setTickerA(pair[0]);
    setTickerB(pair[1]);
    setError(null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8"
    >
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={idA} className="mb-2 block text-sm font-medium text-muted-foreground">
            First ETF
          </label>
          <input
            id={idA}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. SPY"
            value={tickerA}
            onChange={(event) => setTickerA(event.target.value)}
            disabled={isLoading}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-lg font-medium tracking-wide text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div className="hidden shrink-0 items-center justify-center pb-3 text-sm font-semibold text-muted-foreground sm:flex">
          VS
        </div>

        <div className="flex-1">
          <label htmlFor={idB} className="mb-2 block text-sm font-medium text-muted-foreground">
            Second ETF
          </label>
          <input
            id={idB}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. QQQ"
            value={tickerB}
            onChange={(event) => setTickerB(event.target.value)}
            disabled={isLoading}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-lg font-medium tracking-wide text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-accent px-6 text-base font-semibold text-accent-foreground shadow-md transition-all hover:bg-accent-hover hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:shadow-md sm:w-auto"
        >
          {isLoading ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Analyzing…
            </>
          ) : (
            "Compare ETFs"
          )}
        </button>
      </div>

      {error && (
        <p className="mt-3 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <span className="text-xs font-medium text-muted-foreground">Try:</span>
        {EXAMPLE_PAIRS.map((pair) => (
          <button
            key={pair.join("-")}
            type="button"
            onClick={() => applyExample(pair)}
            disabled={isLoading}
            className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pair[0]} vs {pair[1]}
          </button>
        ))}
      </div>
    </form>
  );
}
