import type { Insight } from "@/lib/types";

interface InsightsListProps {
  insights: Insight[];
}

export default function InsightsList({ insights }: InsightsListProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface shadow-lg">
      <div className="border-b border-border px-6 py-5">
        <h2 className="text-base font-semibold text-foreground">Insights</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Key takeaways from this comparison
        </p>
      </div>

      {insights.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          No insights available for this comparison.
        </p>
      ) : (
        <ul>
          {insights.map((insight) => {
            const isWarning = insight.severity === "warning";

            return (
              <li
                key={insight.message}
                className="flex items-start gap-3 border-b border-border px-6 py-4 last:border-0"
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    isWarning ? "bg-warning/10 text-warning" : "bg-accent/10 text-accent"
                  }`}
                >
                  {isWarning ? (
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </span>
                <p className="text-sm leading-relaxed text-foreground">{insight.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
