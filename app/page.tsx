import CursorGlow from "@/components/motion/CursorGlow";
import Reveal from "@/components/motion/Reveal";
import OverlapAnalyzer from "@/components/overlap/OverlapAnalyzer";

const CAPABILITIES = [
  "Weighted overlap score",
  "Sector-by-sector breakdown",
  "Plain-English insights",
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="w-full px-6 py-6 sm:px-10 lg:px-16">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <span className="font-serif text-lg font-medium tracking-tight text-foreground">
            Overlap<span className="text-accent">.</span>
          </span>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            ETF Analysis
          </span>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col justify-center px-6 py-16 sm:px-10 sm:py-20 lg:min-h-[75vh] lg:px-16">
        <CursorGlow>
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-12">
            <div>
              <Reveal>
                <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  ETF Portfolio Analysis
                </span>
              </Reveal>

              <Reveal delay={0.08}>
                <h1 className="mt-6 font-serif text-[2.75rem] font-normal leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-[4.25rem]">
                  See exactly how much your ETFs{" "}
                  <span className="italic text-accent">actually overlap</span>.
                </h1>
              </Reveal>

              <Reveal delay={0.16}>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
                  Compare two ETFs to uncover shared holdings, sector exposure
                  gaps, and diversification risk — backed by real fund data.
                </p>
              </Reveal>

              <Reveal delay={0.24}>
                <ul className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm font-medium text-foreground sm:flex-row sm:gap-8">
                  {CAPABILITIES.map((capability) => (
                    <li key={capability}>{capability}</li>
                  ))}
                </ul>
              </Reveal>
            </div>

            <OverlapAnalyzer />
          </div>
        </CursorGlow>
      </main>

      <footer className="w-full border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-6 py-6 text-center text-xs text-muted-foreground sm:px-10 lg:px-16">
          ETF Overlap Analyzer — built with Next.js. Market data via Alpha Vantage.
        </div>
      </footer>
    </div>
  );
}
