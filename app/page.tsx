import OverlapAnalyzer from "@/components/overlap/OverlapAnalyzer";

const WORKED_EXAMPLE = [
  { name: "Apple", weightA: "7.83%", weightB: "14.76%", counts: "7.83%" },
  { name: "Nvidia", weightA: "5.37%", weightB: "9.95%", counts: "5.37%" },
  { name: "Microsoft", weightA: "5.37%", weightB: "10.31%", counts: "5.37%" },
];

export default function Home() {
  return (
    <>
      <header className="on-night absolute inset-x-0 top-0 z-10 text-white">
        <div className="mx-auto flex max-w-[84rem] items-center justify-between px-5 py-6 sm:px-10 sm:py-8">
          <span className="text-2xl font-semibold tracking-[-0.03em]">Overlap</span>
          <a
            href="#how-it-works"
            className="rounded-sm py-2 text-base font-medium underline-offset-[6px] hover:underline"
          >
            How it works
          </a>
        </div>
      </header>

      <main className="flex-1">
        <OverlapAnalyzer>
          <section className="flex min-h-svh flex-col items-center px-5 pt-[max(7rem,19svh)] text-center sm:px-10">
            <h1 className="type-hero max-w-[66rem] text-[2.75rem] sm:text-6xl lg:text-[5.5rem]">
              See exactly how much your ETFs actually overlap.
            </h1>
            <p className="mt-6 max-w-[40rem] text-balance text-lg leading-relaxed text-on-night md:text-xl">
              Compare two ETFs to uncover shared holdings, sector exposure gaps, and
              diversification risk, backed by real fund data.
            </p>
            <a
              href="#compare"
              className="mt-8 rounded-full bg-white px-8 py-4 text-lg font-semibold text-ink transition-colors duration-200 hover:bg-[#dfe6fa]"
            >
              Compare two ETFs
            </a>
          </section>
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
                SPY and VUG, using fund data retrieved on December 31, 2026
              </caption>
              <thead className="text-sm text-muted sm:text-base">
                <tr>
                  <th scope="col" className="pb-3 font-medium">Company</th>
                  <th scope="col" className="pb-3 text-right font-medium">SPY</th>
                  <th scope="col" className="pb-3 text-right font-medium">VUG</th>
                  <th scope="col" className="pb-3 text-right font-medium">Counts</th>
                </tr>
              </thead>
              <tbody>
                {WORKED_EXAMPLE.map((row) => (
                  <tr key={row.name} className="border-t border-line">
                    <th scope="row" className="py-5 font-semibold">{row.name}</th>
                    <td className="py-5 text-right text-muted">{row.weightA}</td>
                    <td className="py-5 text-right text-muted">{row.weightB}</td>
                    <td className="py-5 text-right font-semibold">{row.counts}</td>
                  </tr>
                ))}
                <tr className="border-t border-line">
                  <th scope="row" colSpan={3} className="py-5 font-semibold">
                    110 more shared holdings
                  </th>
                  <td className="py-5 text-right font-semibold">36.98%</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink text-xl font-semibold sm:text-2xl">
                  <th scope="row" colSpan={3} className="pt-5 font-semibold">Overlap</th>
                  <td className="pt-5 text-right">55.5%</td>
                </tr>
              </tfoot>
            </table>
          </div>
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
            ETF Overlap Analyzer, built with Next.js. Market data from Alpha Vantage.
          </p>
        </div>
      </footer>
    </>
  );
}
