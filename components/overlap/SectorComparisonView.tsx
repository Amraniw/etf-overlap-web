import { motion } from "framer-motion";
import type { SectorComparisonRow } from "@/lib/types";

interface SectorComparisonViewProps {
  tickerA: string;
  tickerB: string;
  sectors: SectorComparisonRow[];
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(" ")
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}

// Sector gaps at or above this many percentage points are flagged as a
// notable divergence - a display-only heuristic, not derived from the API.
const NOTABLE_DIFFERENCE_THRESHOLD = 10;

export default function SectorComparisonView({
  tickerA,
  tickerB,
  sectors,
}: SectorComparisonViewProps) {
  const sorted = [...sectors].sort((a, b) => b.difference - a.difference);

  const maxWeight = sorted.reduce(
    (max, row) => Math.max(max, row.weightA, row.weightB),
    0
  );

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        Detail
      </p>
      <h2 className="mt-2 font-serif text-3xl font-normal text-foreground">Sector exposure</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {tickerA} vs {tickerB} by sector weight, largest differences first
      </p>

      {sorted.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          No comparable sector data available.
        </p>
      ) : (
        <ul className="mt-8">
          {sorted.map((row, index) => {
            const isNotable = row.difference >= NOTABLE_DIFFERENCE_THRESHOLD;
            const barAWidth = maxWeight > 0 ? Math.max(2, (row.weightA / maxWeight) * 100) : 0;
            const barBWidth = maxWeight > 0 ? Math.max(2, (row.weightB / maxWeight) * 100) : 0;

            return (
              <li key={row.sector} className="border-b border-border py-5 last:border-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-foreground">
                    {toTitleCase(row.sector)}
                  </span>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      isNotable ? "text-warning" : "text-muted-foreground"
                    }`}
                  >
                    Δ {row.difference.toFixed(1)} pts
                  </span>
                </div>

                <div className="mt-3 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-16 shrink-0 truncate text-xs font-medium text-muted-foreground">
                      {tickerA}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                      <motion.div
                        className="h-full rounded-full bg-accent"
                        initial={{ width: 0 }}
                        animate={{ width: `${barAWidth}%` }}
                        transition={{
                          duration: 0.6,
                          delay: 0.1 + index * 0.03,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    </div>
                    <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-foreground">
                      {row.weightA.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-16 shrink-0 truncate text-xs font-medium text-muted-foreground">
                      {tickerB}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                      <motion.div
                        className="h-full rounded-full bg-accent/45"
                        initial={{ width: 0 }}
                        animate={{ width: `${barBWidth}%` }}
                        transition={{
                          duration: 0.6,
                          delay: 0.14 + index * 0.03,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    </div>
                    <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-foreground">
                      {row.weightB.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
