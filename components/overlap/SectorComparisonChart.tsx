import { motion } from "framer-motion";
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
const PLOT_HEIGHT = 160;
const COLUMN_WIDTH = 56;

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
    <div className="min-w-0">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        Allocation
      </p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <h2 className="text-lg font-medium text-foreground">Sector mix</h2>

        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            {tickerA}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent/45" />
            {tickerB}
          </span>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          No comparable sector data available.
        </p>
      ) : (
        <div className="mt-8 flex items-start gap-3">
          <div
            className="flex shrink-0 flex-col justify-between text-[10px] font-medium text-muted-foreground"
            style={{ height: PLOT_HEIGHT }}
          >
            <span>{Math.ceil(maxWeight)}%</span>
            <span>0%</span>
          </div>

          <div className="min-w-0 overflow-x-auto">
            <div className="relative w-max">
              <span
                className="absolute inset-x-0 border-t border-border/60"
                style={{ top: 0 }}
              />
              <span
                className="absolute inset-x-0 border-t border-border/60"
                style={{ top: PLOT_HEIGHT / 2 }}
              />
              <span
                className="absolute inset-x-0 border-t border-border"
                style={{ top: PLOT_HEIGHT }}
              />

              <div className="flex items-start gap-3 pr-2">
                {sorted.map((row, index) => {
                  const heightA =
                    maxWeight > 0
                      ? Math.max(row.weightA > 0 ? 2 : 0, (row.weightA / maxWeight) * 100)
                      : 0;
                  const heightB =
                    maxWeight > 0
                      ? Math.max(row.weightB > 0 ? 2 : 0, (row.weightB / maxWeight) * 100)
                      : 0;
                  const label = shortSectorLabel(row.sector);

                  return (
                    <div
                      key={row.sector}
                      className="flex shrink-0 flex-col items-center"
                      style={{ width: COLUMN_WIDTH }}
                    >
                      <div
                        className="flex w-full items-end justify-center gap-1"
                        style={{ height: PLOT_HEIGHT }}
                      >
                        <motion.div
                          className="w-2.5 rounded-t-sm bg-accent"
                          initial={{ height: 0 }}
                          animate={{ height: `${heightA}%` }}
                          transition={{
                            duration: 0.6,
                            delay: 0.1 + index * 0.03,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          title={`${tickerA} · ${label}: ${row.weightA.toFixed(1)}%`}
                        />
                        <motion.div
                          className="w-2.5 rounded-t-sm bg-accent/45"
                          initial={{ height: 0 }}
                          animate={{ height: `${heightB}%` }}
                          transition={{
                            duration: 0.6,
                            delay: 0.13 + index * 0.03,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          title={`${tickerB} · ${label}: ${row.weightB.toFixed(1)}%`}
                        />
                      </div>
                      <p className="mt-2 line-clamp-2 text-center text-[10px] font-medium leading-tight text-muted-foreground">
                        {label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
