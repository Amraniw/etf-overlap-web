"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { HOME_TITLE, pairFromPath, pairPath, pairTitle } from "@/lib/pair";
import type { OverlapResult } from "@/lib/types";
import CopyLink from "./CopyLink";
import DataNotes from "./DataNotes";
import ExampleResult, { type ExampleData } from "./ExampleResult";
import IndustryChart from "./IndustryChart";
import MeetingLight from "./MeetingLight";
import OverlapSummary from "./OverlapSummary";
import ResultSkeleton from "./ResultSkeleton";
import SharedHoldingsTable from "./SharedHoldingsTable";
import TickerForm from "./TickerForm";
import UniqueHoldings from "./UniqueHoldings";

const REQUEST_TIMEOUT_MS = 20_000;
// Most answers arrive sooner than this. Showing placeholders for a moment would
// only make the page flicker.
const SHOW_PLACEHOLDERS_AFTER_MS = 300;

interface ApiErrorBody {
  error?: string;
}

// Never throws: a failure comes back as a message to show.
async function requestComparison(
  tickerA: string,
  tickerB: string
): Promise<{ result: OverlapResult } | { message: string }> {
  try {
    const response = await fetch("/api/overlap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tickerA, tickerB }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const data = (await response.json()) as OverlapResult | ApiErrorBody;
    if (response.ok) return { result: data as OverlapResult };
    return {
      message:
        "error" in data && data.error
          ? data.error
          : "Something went wrong while comparing these ETFs.",
    };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return {
      message: timedOut
        ? "This is taking longer than it should. Please try again."
        : "Couldn't reach the server. Check your connection and try again.",
    };
  }
}

interface OverlapAnalyzerProps {
  // The opening screen, shown above the form.
  children?: ReactNode;
  // A real comparison, shown until the visitor runs their own.
  example: ExampleData;
  // Set when the page was opened at a comparison's own address.
  initialResult?: OverlapResult;
  initialError?: string;
}

export default function OverlapAnalyzer({
  children,
  example,
  initialResult,
  initialError,
}: OverlapAnalyzerProps) {
  // The address decides what is shown, so links, reloads and the back button
  // all agree. Results already fetched are kept by address.
  const pathname = usePathname();
  const pair = pairFromPath(pathname);
  const [results, setResults] = useState<Record<string, OverlapResult>>(() =>
    initialResult ? { [pairPath(initialResult.tickerA, initialResult.tickerB)]: initialResult } : {}
  );
  const [failure, setFailure] = useState<{ path: string; message: string } | null>(
    initialError ? { path: pathname, message: initialError } : null
  );
  const [loadingPair, setLoadingPair] = useState<[string, string] | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  // After a problem the example would look like its answer, so it stays away.
  const [hideExample, setHideExample] = useState(Boolean(initialError));
  // The comparison the visitor just ran, as opposed to a link they opened.
  const [asked, setAsked] = useState<string | null>(null);
  const revealRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const result = results[pathname] ?? null;
  const errorMessage = failure?.path === pathname ? failure.message : null;
  const isLoading = loadingPair !== null;
  const hasOpening = Boolean(children);
  const showsSheet = Boolean(result) || isSlow || !hideExample;

  // Bring a result someone asked for into view and move focus to it, so the
  // answer is the next thing they see, hear or tab from. Opening a link or
  // going back leaves the page where the browser put it.
  useEffect(() => {
    if (!result || !revealRef.current) return;
    revealRef.current = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    headingRef.current?.focus({ preventScroll: true });
    sheetRef.current?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
  }, [result]);

  useEffect(() => {
    if (result) document.title = pairTitle(result.tickerA, result.tickerB, result.weightedOverlap);
    else if (pathname === "/") document.title = HOME_TITLE;
  }, [result, pathname]);

  const compare = useCallback(async (tickerA: string, tickerB: string) => {
    const from = window.location.pathname;
    setLoadingPair([tickerA, tickerB]);
    setFailure(null);
    const slowTimer = setTimeout(() => setIsSlow(true), SHOW_PLACEHOLDERS_AFTER_MS);

    try {
      const answer = await requestComparison(tickerA, tickerB);
      if ("message" in answer) {
        revealRef.current = false;
        setFailure({ path: from, message: answer.message });
        setHideExample(true);
        return;
      }

      const path = pairPath(tickerA, tickerB);
      setAsked(path);
      setResults((known) => ({ ...known, [path]: answer.result }));
      if (path !== window.location.pathname) window.history.pushState(null, "", path);
    } finally {
      clearTimeout(slowTimer);
      setIsSlow(false);
      setLoadingPair(null);
    }
  }, []);

  function handleSubmit(tickerA: string, tickerB: string) {
    revealRef.current = true;
    void compare(tickerA, tickerB);
  }

  // Returns what went wrong, if anything.
  async function loadAllShared({ tickerA, tickerB }: OverlapResult): Promise<string | null> {
    const answer = await requestComparison(tickerA, tickerB);
    if ("message" in answer) return answer.message;
    setResults((known) => ({ ...known, [pairPath(tickerA, tickerB)]: answer.result }));
    return null;
  }

  // Going forward to a comparison after a reload: the address is known but its
  // result is not.
  const missing = pair && !result && !errorMessage && !isLoading ? pathname : null;
  useEffect(() => {
    const wanted = missing && pairFromPath(missing);
    if (!wanted) return;
    const timer = setTimeout(() => void compare(...wanted));
    return () => clearTimeout(timer);
  }, [missing, compare]);

  // The discs rest partly met, draw together while comparing, and settle at
  // the overlap that was measured.
  const meet = isLoading ? 1 : result ? Math.min(1, result.weightedOverlap / 100) : 0.55;
  const Heading = hasOpening ? "h2" : "h1";

  return (
    <div className="isolate">
      <div className="on-night relative text-white">
        <MeetingLight meet={meet} anchor="#ticker-fields" heading="#compare-title" startFramed={!hasOpening} />
        {children}
        <section
          id="compare"
          aria-labelledby="compare-title"
          className={`flex scroll-mt-0 flex-col justify-center px-5 sm:px-10 ${
            hasOpening ? "min-h-[92svh] pb-52 pt-24" : `pt-32 sm:pt-36 ${showsSheet ? "pb-48" : "pb-24"}`
          }`}
        >
          <Heading
            id="compare-title"
            className={`type-hero mx-auto text-center text-4xl sm:text-5xl ${
              hasOpening ? "max-w-[18ch] lg:text-6xl" : ""
            }`}
          >
            {!hasOpening && result
              ? `How much do ${result.tickerA} and ${result.tickerB} overlap?`
              : "Which two ETFs do you want to compare?"}
          </Heading>
          <div className="relative z-20 mx-auto mt-10 w-full max-w-[60rem] md:mt-12">
            <TickerForm
              onSubmit={handleSubmit}
              pair={pair}
              isLoading={isLoading}
              serverError={errorMessage}
              onInvalid={() => setHideExample(true)}
            />
          </div>
        </section>
      </div>

      <p role="status" className="sr-only">
        {loadingPair
          ? `Comparing ${loadingPair[0]} and ${loadingPair[1]}`
          : result && asked === pathname
            ? `${result.tickerA} and ${result.tickerB} overlap by ${result.weightedOverlap.toFixed(1)}%`
            : ""}
      </p>
      <div
        hidden={!showsSheet}
        className="relative z-10 mx-auto -mt-28 w-full max-w-[84rem] px-3 sm:px-10"
      >
        <div
          ref={sheetRef}
          aria-busy={isLoading}
          className={`flex scroll-mt-4 sm:scroll-mt-8 flex-col gap-16 rounded-[1.75rem] bg-surface px-5 py-8 shadow-sheet transition-opacity duration-300 sm:gap-24 sm:p-12 lg:p-16 ${
            isLoading && !isSlow ? "[&>*]:opacity-40" : ""
          }`}
        >
          {isSlow && loadingPair ? (
            <ResultSkeleton tickerA={loadingPair[0]} tickerB={loadingPair[1]} />
          ) : result ? (
            <>
              <OverlapSummary
                key={`${result.tickerA}-${result.tickerB}`}
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                weightedOverlap={result.weightedOverlap}
                sharedCount={result.sharedCount}
                takeaway={result.takeaway}
                countUp={asked === pathname}
                action={<CopyLink key={pathname} />}
                headingRef={headingRef}
              />
              <DataNotes funds={result.funds} notices={result.notices} />
              <SharedHoldingsTable
                key={`shared-${pathname}`}
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                holdings={result.sharedHoldings}
                total={result.sharedCount}
                loadAll={() => loadAllShared(result)}
              />
              <UniqueHoldings
                tickers={[result.tickerA, result.tickerB]}
                unique={result.unique}
              />
              <IndustryChart
                key={`industries-${result.tickerA}-${result.tickerB}`}
                tickerA={result.tickerA}
                tickerB={result.tickerB}
                sectors={result.sectorComparison}
                problem={result.industryProblem}
              />
            </>
          ) : (
            <ExampleResult {...example} />
          )}
        </div>
      </div>
    </div>
  );
}
