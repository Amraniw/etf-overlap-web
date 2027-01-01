import type { Insight } from "@/lib/types";

interface InsightsListProps {
  insights: Insight[];
}

export default function InsightsList({ insights }: InsightsListProps) {
  const infoInsights = insights.filter((insight) => insight.severity === "info");
  const warningInsights = insights.filter((insight) => insight.severity === "warning");

  return (
    <section>
      <h2 className="type-title text-2xl sm:text-3xl">Insights</h2>

      {insights.length === 0 ? (
        <p className="mt-8 text-base text-muted">
          No insights available for this comparison.
        </p>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          {infoInsights.length > 0 && (
            <ul className="flex max-w-xl flex-col gap-5 text-lg leading-relaxed">
              {infoInsights.map((insight) => (
                <li key={insight.message}>{insight.message}</li>
              ))}
            </ul>
          )}

          {warningInsights.map((insight) => (
            <p
              key={insight.message}
              className="self-start rounded-3xl bg-ground p-7 text-xl font-medium leading-snug sm:p-9 sm:text-2xl"
            >
              {insight.message}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
