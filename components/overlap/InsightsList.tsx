import type { Insight } from "@/lib/types";

interface InsightsListProps {
  insights: Insight[];
}

export default function InsightsList({ insights }: InsightsListProps) {
  const infoInsights = insights.filter((insight) => insight.severity === "info");
  const warningInsights = insights.filter((insight) => insight.severity === "warning");

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        Takeaways
      </p>
      <h2 className="mt-2 font-serif text-3xl font-normal text-foreground">Insights</h2>

      {insights.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          No insights available for this comparison.
        </p>
      ) : (
        <div className="mt-8 flex flex-col gap-8">
          {infoInsights.length > 0 && (
            <ul className="flex flex-col gap-3">
              {infoInsights.map((insight) => (
                <li
                  key={insight.message}
                  className="flex items-start gap-3 text-base leading-relaxed text-foreground"
                >
                  <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  <span>{insight.message}</span>
                </li>
              ))}
            </ul>
          )}

          {warningInsights.map((insight) => (
            <blockquote key={insight.message} className="border-l-2 border-warning py-1 pl-6">
              <p className="font-serif text-2xl font-normal leading-snug text-foreground sm:text-3xl">
                {insight.message}
              </p>
            </blockquote>
          ))}
        </div>
      )}
    </div>
  );
}
