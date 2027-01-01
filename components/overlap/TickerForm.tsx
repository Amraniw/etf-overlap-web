"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { normalizeTicker, tickerProblem } from "@/lib/ticker";
import FundField from "./FundField";

interface TickerFormProps {
  onSubmit: (tickerA: string, tickerB: string) => void;
  // Called when what was typed can't be compared.
  onInvalid?: () => void;
  // The comparison being shown, so the boxes always match it.
  pair?: [string, string] | null;
  isLoading?: boolean;
  // Why the last comparison failed. A problem with what was just typed replaces it.
  serverError?: string | null;
}

const EXAMPLE_PAIRS: Array<[string, string]> = [
  ["SPY", "VUG"],
  ["VOO", "VTI"],
  ["ARKK", "SPY"],
];

export default function TickerForm({
  onSubmit,
  onInvalid,
  pair = null,
  isLoading = false,
  serverError = null,
}: TickerFormProps) {
  const [tickerA, setTickerA] = useState(pair?.[0] ?? "");
  const [tickerB, setTickerB] = useState(pair?.[1] ?? "");
  const [error, setError] = useState<{ message: string; fields: Array<"a" | "b"> } | null>(null);

  const shownPair = pair?.join("-") ?? "";
  const [lastPair, setLastPair] = useState(shownPair);
  if (shownPair !== lastPair) {
    setLastPair(shownPair);
    setTickerA(pair?.[0] ?? "");
    setTickerB(pair?.[1] ?? "");
    setError(null);
  }

  const message = error?.message ?? serverError;

  const errorId = useId();
  const inputA = useRef<HTMLInputElement>(null);
  const inputB = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);

  // The form is often at the bottom of the screen, with the message below it.
  useEffect(() => {
    if (message) messageRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [message]);

  // On a slow connection people type before the page is ready. Keep that text.
  useEffect(() => {
    if (inputA.current?.value) setTickerA(inputA.current.value);
    if (inputB.current?.value) setTickerB(inputB.current.value);
  }, []);

  function compare(rawA: string, rawB: string) {
    if (isLoading) return;

    for (const [field, value, input] of [
      ["a", rawA, inputA],
      ["b", rawB, inputB],
    ] as const) {
      const problem = tickerProblem(value);
      if (problem) {
        setError({ message: problem, fields: [field] });
        onInvalid?.();
        input.current?.focus();
        return;
      }
    }

    const a = normalizeTicker(rawA);
    const b = normalizeTicker(rawB);
    if (a === b) {
      setError({ message: "Enter two different tickers to compare.", fields: ["a", "b"] });
      onInvalid?.();
      inputB.current?.focus();
      return;
    }

    setError(null);
    onSubmit(a, b);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    compare(tickerA, tickerB);
  }

  function runExample([a, b]: [string, string]) {
    if (isLoading) return;
    setTickerA(a);
    setTickerB(b);
    compare(a, b);
  }

  // Nothing is truly disabled while comparing: that would drop keyboard focus.
  return (
    // The address is for a press of Compare before the page is ready.
    <form action="/compare" onSubmit={handleSubmit} className="w-full scroll-mt-4">
      <div
        id="ticker-fields"
        className="relative grid grid-cols-2 rounded-[1.75rem] bg-surface text-ink shadow-form has-[input:focus]:ring-2 has-[input:focus]:ring-[#8ea6f2] md:grid-cols-[1fr_1fr_auto] md:rounded-full"
      >
        <FundField
          name="a"
          label="First ETF"
          value={tickerA}
          onChange={setTickerA}
          inputRef={inputA}
          readOnly={isLoading}
          invalid={error?.fields.includes("a") ?? false}
          errorId={errorId}
          className="rounded-tl-[1.75rem] md:rounded-l-full"
        />
        <FundField
          name="b"
          label="Second ETF"
          value={tickerB}
          onChange={setTickerB}
          inputRef={inputB}
          readOnly={isLoading}
          invalid={error?.fields.includes("b") ?? false}
          errorId={errorId}
          className="rounded-tr-[1.75rem] border-l border-line md:rounded-none"
          listClassName="md:left-auto"
        />
        <div className="col-span-2 border-t border-line p-2.5 md:col-span-1 md:border-t-0 md:p-3">
          <button
            type="submit"
            aria-disabled={isLoading}
            className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-[1.25rem] bg-ink px-8 text-lg font-semibold text-white transition-colors duration-200 hover:bg-[#1c2f66] focus-visible:outline-fund-a active:bg-night aria-disabled:cursor-progress aria-disabled:hover:bg-ink md:h-full md:w-52 md:rounded-full"
          >
            {isLoading && (
              <svg className="h-5 w-5 animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
            {isLoading ? "Comparing…" : "Compare"}
          </button>
        </div>
      </div>

      {message && (
        <p
          ref={messageRef}
          id={errorId}
          className="mx-auto scroll-mb-6 mt-4 w-fit max-w-2xl rounded-2xl bg-surface px-5 py-3 text-base font-medium text-danger"
          role="alert"
        >
          {message}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <span className="w-full text-center text-sm text-white sm:mr-1 sm:w-auto sm:text-base">
          Try a pair
        </span>
        {EXAMPLE_PAIRS.map((example) => (
          <button
            key={example.join("-")}
            type="button"
            onClick={() => runExample(example)}
            aria-disabled={isLoading}
            className="cursor-pointer rounded-full bg-night/60 px-3.5 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-night aria-disabled:cursor-progress aria-disabled:opacity-60 sm:px-4 sm:text-base"
          >
            {example[0]} vs {example[1]}
          </button>
        ))}
      </div>
    </form>
  );
}
