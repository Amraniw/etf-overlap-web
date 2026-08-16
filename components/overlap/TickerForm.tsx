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
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex w-full flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 sm:flex-row sm:items-stretch sm:divide-x sm:divide-y-0 sm:rounded-full">
        <div className="flex-1 px-5 py-4 sm:py-3.5">
          <label htmlFor={idA} className="sr-only">
            First ETF
          </label>
          <input
            id={idA}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="First ETF, e.g. SPY"
            value={tickerA}
            onChange={(event) => setTickerA(event.target.value)}
            disabled={isLoading}
            className="w-full bg-transparent text-base font-medium tracking-wide text-foreground outline-none placeholder:text-muted-foreground/60 disabled:cursor-not-allowed disabled:opacity-60 sm:text-lg"
          />
        </div>

        <div className="flex shrink-0 items-center justify-center px-5 py-1 sm:px-4 sm:py-0">
          <span className="text-xs font-medium text-muted-foreground">vs</span>
        </div>

        <div className="flex-1 px-5 py-4 sm:py-3.5">
          <label htmlFor={idB} className="sr-only">
            Second ETF
          </label>
          <input
            id={idB}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="Second ETF, e.g. QQQ"
            value={tickerB}
            onChange={(event) => setTickerB(event.target.value)}
            disabled={isLoading}
            className="w-full bg-transparent text-base font-medium tracking-wide text-foreground outline-none placeholder:text-muted-foreground/60 disabled:cursor-not-allowed disabled:opacity-60 sm:text-lg"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="flex shrink-0 items-center justify-center gap-2 bg-accent px-7 py-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70 sm:py-0"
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
            "Compare"
          )}
        </button>
      </div>

      {error && (
        <p className="mt-3 px-1 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 px-1">
        <span className="text-xs font-medium text-muted-foreground">Try:</span>
        {EXAMPLE_PAIRS.map((pair) => (
          <button
            key={pair.join("-")}
            type="button"
            onClick={() => applyExample(pair)}
            disabled={isLoading}
            className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pair[0]} vs {pair[1]}
          </button>
        ))}
      </div>
    </form>
  );
}
