import type { OverlapResult } from "@/lib/types";

interface OverlapSummaryProps {
  result: OverlapResult;
}

type OverlapTone = "success" | "warning" | "danger";

const TONE_STYLES: Record<
  OverlapTone,
  { text: string; bg: string; border: string; bar: string; dot: string }
> = {
  success: {
    text: "text-success",
    bg: "bg-success/10",
    border: "border-success/30",
    bar: "from-success to-success/70",
    dot: "bg-success",
  },
  warning: {
    text: "text-warning",
    bg: "bg-warning/10",
    border: "border-warning/30",
    bar: "from-warning to-warning/70",
    dot: "bg-warning",
  },
  danger: {
    text: "text-danger",
    bg: "bg-danger/10",
    border: "border-danger/30",
    bar: "from-danger to-danger/70",
    dot: "bg-danger",
  },
};

// Thresholds mirror generateInsights() in lib/analysis.ts, so the visual
// classification here always agrees with the text insights generated later.
function classifyOverlap(weightedOverlap: number): { tone: OverlapTone; label: string } {
  if (weightedOverlap >= 50) {
    return { tone: "danger", label: "High overlap" };
  }
  if (weightedOverlap >= 25) {
    return { tone: "warning", label: "Moderate overlap" };
  }
  return { tone: "success", label: "Low overlap" };
}

export default function OverlapSummary({ result }: OverlapSummaryProps) {
  const { tickerA, tickerB, weightedOverlap, sharedHoldings } = result;
  const percent = Math.min(100, Math.max(0, weightedOverlap));
  const { tone, label } = classifyOverlap(percent);
  const styles = TONE_STYLES[tone];

  const description =
    tone === "danger"
      ? `${tickerA} and ${tickerB} overlap significantly, so holding both may not meaningfully reduce risk.`
      : tone === "warning"
        ? `${tickerA} and ${tickerB} share a moderate amount of overlap — some diversification benefit remains, but real correlation exists.`
        : `${tickerA} and ${tickerB} share relatively little overlap, so holding both can meaningfully improve diversification.`;

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Weighted overlap score
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-3 sm:gap-4">
        <span className="text-6xl font-bold leading-none tracking-tight text-foreground sm:text-7xl">
          {percent.toFixed(1)}
          <span className="text-3xl font-semibold text-muted-foreground sm:text-4xl">%</span>
        </span>
        <span
          className={`mb-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles.border} ${styles.bg} ${styles.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
          {label}
        </span>
      </div>

      <p className="mt-2 text-sm font-medium text-muted-foreground">
        {tickerA} <span className="font-normal">vs</span> {tickerB} · {sharedHoldings.length} shared
        holdings
      </p>

      <div className="mt-6 sm:mt-8">
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out ${styles.bar}`}
            style={{ width: `${percent}%` }}
          />
          <span className="absolute inset-y-0 w-px bg-surface" style={{ left: "25%" }} />
          <span className="absolute inset-y-0 w-px bg-surface" style={{ left: "50%" }} />
        </div>
        <div className="mt-2 flex justify-between text-[11px] font-medium text-muted-foreground">
          <span>0%</span>
          <span>100%</span>
        </div>
      </div>

      <p className="mt-6 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </section>
  );
}
