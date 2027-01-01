import type { SectorComparisonRow } from "@/lib/types";

interface SectorComparisonChartProps {
  tickerA: string;
  tickerB: string;
  sectors: SectorComparisonRow[];
}

const SECTOR_LABELS: Record<string, string> = {
  "INFORMATION TECHNOLOGY": "Info Tech",
  FINANCIALS: "Financials",
  "COMMUNICATION SERVICES": "Comm Svcs",
  "CONSUMER DISCRETIONARY": "Cons Disc",
  HEALTHCARE: "Healthcare",
  INDUSTRIALS: "Industrials",
  "CONSUMER STAPLES": "Cons Staples",
  ENERGY: "Energy",
  UTILITIES: "Utilities",
  MATERIALS: "Materials",
  "REAL ESTATE": "Real Estate",
};

function shortSectorLabel(sector: string): string {
  return (
    SECTOR_LABELS[sector.toUpperCase()] ??
    sector
      .toLowerCase()
      .split(" ")
      .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
      .join(" ")
  );
}

// Plot area height in px - bars are positioned against this fixed frame so
// every column's baseline lines up regardless of label text length.
const PLOT_HEIGHT = 240;
const MIN_COLUMN_WIDTH = 64;

export default function SectorComparisonChart({
  tickerA,
  tickerB,
  sectors,
}: SectorComparisonChartProps) {
  // Largest allocations first - a different, complementary ordering to the
  // detailed list below (which sorts by largest difference).
  const sorted = [...sectors].sort(
    (a, b) => b.weightA + b.weightB - (a.weightA + a.weightB)
  );

  const maxWeight = sorted.reduce(
    (max, row) => Math.max(max, row.weightA, row.weightB),
    0
  );

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="type-title text-2xl sm:text-3xl">Sector mix</h2>
        <div className="flex items-center gap-6 text-sm font-medium sm:text-base">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-fund-a" />
            {tickerA}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-fund-b" />
            {tickerB}
          </span>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="mt-8 text-base text-muted">
          No comparable sector data available.
        </p>
      ) : (
        <div className="mt-10 flex items-start gap-3">
          <div
            className="flex shrink-0 flex-col justify-between text-xs text-muted"
            style={{ height: PLOT_HEIGHT }}
          >
            <span>{Math.ceil(maxWeight)}%</span>
            <span>0%</span>
          </div>

          <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden pb-2" tabIndex={0} role="group" aria-label="Sector mix chart">
            <div className="flex min-w-max">
              {sorted.map((row) => {
                const label = shortSectorLabel(row.sector);
                const bars = [
                  { ticker: tickerA, weight: row.weightA, color: "bg-fund-a" },
                  { ticker: tickerB, weight: row.weightB, color: "bg-fund-b" },
                ];

                return (
                  <div key={row.sector} className="flex-1" style={{ minWidth: MIN_COLUMN_WIDTH }}>
                    <div
                      className="flex items-end justify-center gap-0.5 border-b border-ink/25"
                      style={{ height: PLOT_HEIGHT }}
                    >
                      {bars.map(({ ticker, weight, color }) => (
                        <div
                          key={ticker}
                          className={`w-4 rounded-t-[3px] lg:w-6 ${color}`}
                          style={{
                            height:
                              maxWeight > 0
                                ? `${Math.max(weight > 0 ? 1 : 0, (weight / maxWeight) * 100)}%`
                                : 0,
                          }}
                          title={`${ticker}, ${label}: ${weight.toFixed(1)}%`}
                        />
                      ))}
                    </div>
                    <p className="mt-3 px-1 text-center text-xs leading-tight text-muted">
                      {label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
