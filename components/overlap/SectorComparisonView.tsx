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
    <section className="rounded-2xl border border-border bg-surface shadow-lg">
      <div className="border-b border-border px-6 py-5">
        <h2 className="text-base font-semibold text-foreground">Sector exposure</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {tickerA} vs {tickerB} by sector weight, largest differences first
        </p>
      </div>

      {sorted.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          No comparable sector data available.
        </p>
      ) : (
        <ul>
          {sorted.map((row) => {
            const isNotable = row.difference >= NOTABLE_DIFFERENCE_THRESHOLD;
            const barAWidth = maxWeight > 0 ? Math.max(2, (row.weightA / maxWeight) * 100) : 0;
            const barBWidth = maxWeight > 0 ? Math.max(2, (row.weightB / maxWeight) * 100) : 0;

            return (
              <li key={row.sector} className="border-b border-border px-6 py-4 last:border-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-foreground">
                    {toTitleCase(row.sector)}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                      isNotable
                        ? "border-warning/30 bg-warning/10 text-warning"
                        : "border-border bg-background text-muted-foreground"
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
                      <div
                        className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
                        style={{ width: `${barAWidth}%` }}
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
                      <div
                        className="h-full rounded-full bg-accent/45 transition-[width] duration-500 ease-out"
                        style={{ width: `${barBWidth}%` }}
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
    </section>
  );
}
