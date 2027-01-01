import Link from "next/link";
import type { ReactNode } from "react";
import type { ExampleData } from "@/components/overlap/ExampleResult";
import OverlapAnalyzer from "@/components/overlap/OverlapAnalyzer";
import { compareFunds } from "@/lib/compare";
import { formatDate } from "@/lib/notices";
import type { OverlapResult } from "@/lib/types";

const EXAMPLE = { tickerA: "SPY", tickerB: "VUG" };

const ABOUT_THE_DATA = [
  {
    title: "Where the holdings come from",
    text: "Each fund lists everything it owns in a report to the US Securities and Exchange Commission (SEC), called Form N-PORT. Every comparison links to the two reports it uses.",
  },
  {
    title: "How old they can be",
    text: "Funds report every quarter, and the SEC publishes the reports about two months later. Holdings are usually two to five months old, so recent changes aren't included. Every comparison shows its dates.",
  },
  {
    title: "What we can't match",
    text: "We match exact securities. A company's shares on its home market and its US-listed receipts (ADRs) count as different, so the score can be too low, mostly for international funds. Cash, contracts and private holdings aren't matched either. When that is too much of a fund, we don't show a score.",
  },
];

async function getExample(): Promise<ExampleData> {
  const result = await compareFunds(EXAMPLE.tickerA, EXAMPLE.tickerB);
  const [a, b] = result.funds;
  if (a.date !== b.date) throw new Error("The example funds need holdings from the same day");
  return {
    ...EXAMPLE,
    weightedOverlap: result.weightedOverlap,
    sharedCount: result.sharedCount,
    takeaway: result.takeaway,
    topHoldings: result.sharedHoldings.slice(0, 4),
    date: a.date,
  };
}

interface SitePageProps {
  // The opening screen. Pages for one comparison skip it and start at the form.
  opening?: ReactNode;
  initialResult?: OverlapResult;
  // Why the comparison in the address can't be shown.
  initialError?: string;
}

export default async function SitePage({ opening, initialResult, initialError }: SitePageProps) {
  const example = await getExample();
  const worked = example.topHoldings.slice(0, 3);
  const rest =
    example.weightedOverlap - worked.reduce((sum, holding) => sum + holding.sharedWeight, 0);

  return (
    <>
      <header className="on-night absolute inset-x-0 top-0 z-10 text-white">
        <div className="mx-auto flex max-w-[84rem] items-center justify-between px-5 py-6 sm:px-10 sm:py-8">
          <Link href="/" className="rounded-sm text-2xl font-semibold tracking-[-0.03em]">
            Overlap
          </Link>
          <a
            href="#how-it-works"
            className="rounded-sm py-2 text-base font-medium underline-offset-[6px] hover:underline"
          >
            How it works
          </a>
        </div>
      </header>

      <main className="flex-1">
        <OverlapAnalyzer example={example} initialResult={initialResult} initialError={initialError}>
          {opening}
        </OverlapAnalyzer>

        <section
          id="how-it-works"
          className="mx-auto grid max-w-[84rem] gap-x-20 gap-y-12 px-5 py-24 sm:px-10 sm:py-36 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
        >
          <div>
            <h2 className="type-title text-4xl sm:text-5xl">How the score works</h2>
            <p className="mt-6 max-w-[30rem] text-lg leading-relaxed text-muted">
              Two funds can own the same company in very different amounts. For every
              stock they both hold, we count the smaller of the two amounts, because that
              is the part you would own twice.
            </p>
            <p className="mt-4 max-w-[30rem] text-lg leading-relaxed text-muted">
              Add those up and you have the overlap: the share of each fund that the other
              one already gives you.
            </p>
          </div>

          <div>
            <table className="w-full border-collapse text-left text-base sm:text-lg">
              <caption className="pb-5 text-left text-base text-muted">
                {example.tickerA} and {example.tickerB}, using holdings from {formatDate(example.date)}
              </caption>
              <thead className="text-sm text-muted sm:text-base">
                <tr>
                  <th scope="col" className="pb-3 font-medium">Company</th>
                  <th scope="col" className="pb-3 text-right font-medium">{example.tickerA}</th>
                  <th scope="col" className="pb-3 text-right font-medium">{example.tickerB}</th>
                  <th scope="col" className="pb-3 text-right font-medium">Counts</th>
                </tr>
              </thead>
              <tbody>
                {worked.map((holding) => (
                  <tr key={holding.id} className="border-t border-line">
                    <th scope="row" className="py-5 font-semibold">{holding.description}</th>
                    <td className="py-5 text-right text-muted">{holding.weightA.toFixed(2)}%</td>
                    <td className="py-5 text-right text-muted">{holding.weightB.toFixed(2)}%</td>
                    <td className="py-5 text-right font-semibold">{holding.sharedWeight.toFixed(2)}%</td>
                  </tr>
                ))}
                <tr className="border-t border-line">
                  <th scope="row" colSpan={3} className="py-5 font-semibold">
                    {(example.sharedCount - worked.length).toLocaleString("en-US")} more shared holdings
                  </th>
                  <td className="py-5 text-right font-semibold">{rest.toFixed(2)}%</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink text-xl font-semibold sm:text-2xl">
                  <th scope="row" colSpan={3} className="pt-5 font-semibold">Overlap</th>
                  <td className="pt-5 text-right">{example.weightedOverlap.toFixed(1)}%</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <dl className="grid gap-x-16 gap-y-10 border-t border-line pt-12 lg:col-span-2 lg:grid-cols-3">
            {ABOUT_THE_DATA.map(({ title, text }) => (
              <div key={title}>
                <dt className="text-lg font-semibold">{title}</dt>
                <dd className="mt-3 max-w-[40rem] text-base leading-relaxed text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="on-night light-field text-white">
        <div className="mx-auto max-w-[84rem] px-5 pb-8 pt-20 sm:px-10 sm:pt-32">
          <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
            <h2 className="type-hero max-w-[16ch] text-4xl sm:text-6xl">
              Check the two funds you have in mind.
            </h2>
            <a
              href="#compare"
              className="rounded-full bg-white px-8 py-4 text-lg font-semibold text-ink transition-colors duration-200 hover:bg-[#dfe6fa]"
            >
              Compare two ETFs
            </a>
          </div>
          <p className="mt-20 text-sm text-on-night sm:mt-28 sm:text-base">
            ETF Overlap Analyzer, built with Next.js. Holdings come from the reports funds file with the US Securities and Exchange
            Commission (SEC) every quarter.
          </p>
        </div>
      </footer>
    </>
  );
}
