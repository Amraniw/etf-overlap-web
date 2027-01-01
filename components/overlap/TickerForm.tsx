"use client";

import { useId, useState, type FormEvent } from "react";

interface TickerFormProps {
  onSubmit: (tickerA: string, tickerB: string) => void;
  isLoading?: boolean;
}

const EXAMPLE_PAIRS: Array<[string, string]> = [
  ["SPY", "VUG"],
  ["VOO", "VTI"],
  ["ARKK", "SPY"],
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
      <div
        id="ticker-fields"
        className="grid grid-cols-2 rounded-[1.75rem] bg-surface text-ink shadow-form has-[input:focus]:ring-2 has-[input:focus]:ring-[#8ea6f2] md:grid-cols-[1fr_1fr_auto] md:rounded-full"
      >
        <label
          htmlFor={idA}
          className="rounded-tl-[1.75rem] md:rounded-l-full block cursor-text px-5 py-4 transition-colors duration-200 focus-within:bg-[#e9eefb] md:px-10 md:py-5"
        >
          <span className="block text-sm text-muted md:text-[0.9375rem]">First ETF</span>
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
            className="mt-0.5 w-full bg-transparent text-2xl font-medium uppercase tracking-tight text-ink outline-none placeholder:font-normal placeholder:normal-case placeholder:text-[#6b7590] disabled:cursor-not-allowed md:text-[2rem]"
          />
        </label>
        <label
          htmlFor={idB}
          className="rounded-tr-[1.75rem] border-l border-line md:rounded-none block cursor-text px-5 py-4 transition-colors duration-200 focus-within:bg-[#e9eefb] md:px-10 md:py-5"
        >
          <span className="block text-sm text-muted md:text-[0.9375rem]">Second ETF</span>
          <input
            id={idB}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. VUG"
            value={tickerB}
            onChange={(event) => setTickerB(event.target.value)}
            disabled={isLoading}
            className="mt-0.5 w-full bg-transparent text-2xl font-medium uppercase tracking-tight text-ink outline-none placeholder:font-normal placeholder:normal-case placeholder:text-[#6b7590] disabled:cursor-not-allowed md:text-[2rem]"
          />
        </label>
        <div className="col-span-2 border-t border-line p-2.5 md:col-span-1 md:border-t-0 md:p-3">
          <button
            type="submit"
            disabled={isLoading}
            className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-[1.25rem] bg-ink px-8 text-lg font-semibold text-white transition-colors duration-200 hover:bg-[#1c2f66] focus-visible:outline-fund-a active:bg-night disabled:cursor-progress disabled:hover:bg-ink md:h-full md:w-52 md:rounded-full"
          >
            {isLoading && (
              <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
            {isLoading ? "Analyzing…" : "Compare"}
          </button>
        </div>
      </div>

      {error && (
        <p
          className="mx-auto mt-4 w-fit rounded-2xl bg-surface px-5 py-3 text-base font-medium text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="w-full text-center text-sm text-white sm:mr-1 sm:w-auto sm:text-base">
          Try a pair
        </span>
        {EXAMPLE_PAIRS.map((pair) => (
          <button
            key={pair.join("-")}
            type="button"
            onClick={() => applyExample(pair)}
            disabled={isLoading}
            className="cursor-pointer rounded-full bg-night/60 px-3.5 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-night disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-base"
          >
            {pair[0]} vs {pair[1]}
          </button>
        ))}
      </div>
    </form>
  );
}
