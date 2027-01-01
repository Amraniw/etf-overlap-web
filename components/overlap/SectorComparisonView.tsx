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
    <section>
      <h2 className="type-title text-2xl sm:text-3xl">Sector exposure</h2>
      <p className="mt-3 text-base text-muted">
        The gap between {tickerA} and {tickerB} in each sector, largest first.
      </p>

      {sorted.length === 0 ? (
        <p className="mt-8 text-base text-muted">
          No comparable sector data available.
        </p>
      ) : (
        <ul className="mt-8">
          {sorted.map((row) => {
            const position = (weight: number) =>
              maxWeight > 0 ? (weight / maxWeight) * 100 : 0;
            const a = position(row.weightA);
            const b = position(row.weightB);

            return (
              <li
                key={row.sector}
                className="grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-3 border-t border-line py-5 md:grid-cols-[13rem_1fr_13rem_6rem]"
              >
                <span className="text-base font-semibold">{toTitleCase(row.sector)}</span>

                <div className="order-last col-span-2 px-2 md:order-none md:col-span-1" aria-hidden="true">
                  <div className="relative h-4">
                    <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
                    <span
                      className="absolute top-1/2 h-1 -translate-y-1/2 bg-ink/25"
                      style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(a - b)}%` }}
                    />
                    <span
                      className="absolute top-0 h-4 w-4 -translate-x-1/2 rounded-full bg-fund-b"
                      style={{ left: `${b}%` }}
                    />
                    {/* Shrinks when the weights nearly match, so both colors stay visible */}
                    <span
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fund-a ${
                        Math.abs(a - b) < 1.5 ? "h-2 w-2" : "h-4 w-4"
                      }`}
                      style={{ left: `${a}%` }}
                    />
                  </div>
                </div>

                <span className="order-3 col-span-2 flex gap-5 text-sm text-muted md:order-none md:col-span-1 md:justify-end">
                  <span>
                    {tickerA} {row.weightA.toFixed(1)}%
                  </span>
                  <span>
                    {tickerB} {row.weightB.toFixed(1)}%
                  </span>
                </span>

                <span className="text-right text-base font-semibold">
                  {row.difference.toFixed(1)} pts
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
