import OverlapAnalyzer from "@/components/overlap/OverlapAnalyzer";

const FEATURES = [
  "Weighted overlap score",
  "Sector-by-sector breakdown",
  "Plain-English insights",
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="w-full">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-2.5 px-6 py-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-bold text-accent-foreground">
            EO
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            ETF Overlap Analyzer
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 pb-24 pt-8 sm:pt-12">
        <div className="flex w-full max-w-3xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            ETF Portfolio Analysis
          </span>

          <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl md:text-6xl">
            See exactly how much your ETFs{" "}
            <span className="bg-gradient-to-r from-accent to-success bg-clip-text text-transparent">
              actually overlap
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Compare two ETFs to uncover shared holdings, sector exposure gaps,
            and diversification risk — instantly, backed by real fund data.
          </p>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-1.5">
                <svg
                  className="h-3.5 w-3.5 text-success"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                    clipRule="evenodd"
                  />
                </svg>
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 w-full max-w-3xl">
          <OverlapAnalyzer />
        </div>
      </main>

      <footer className="w-full border-t border-border">
        <div className="mx-auto w-full max-w-5xl px-6 py-6 text-center text-xs text-muted-foreground">
          ETF Overlap Analyzer — built with Next.js. Market data via Alpha Vantage.
        </div>
      </footer>
    </div>
  );
}
