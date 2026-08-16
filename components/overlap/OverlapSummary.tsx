import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";
import type { OverlapResult } from "@/lib/types";

interface OverlapSummaryProps {
  result: OverlapResult;
}

type OverlapTone = "success" | "warning" | "danger";

const TONE_STYLES: Record<OverlapTone, { text: string; bar: string; dot: string }> = {
  success: {
    text: "text-success",
    bar: "from-success to-success/70",
    dot: "bg-success",
  },
  warning: {
    text: "text-warning",
    bar: "from-warning to-warning/70",
    dot: "bg-warning",
  },
  danger: {
    text: "text-danger",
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

// Counts up from 0 to `value` on mount instead of just appearing - the
// single most noticeable "premium fintech dashboard" touch on this page.
function AnimatedPercent({ value }: { value: number }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => latest.toFixed(1));

  useEffect(() => {
    const controls = animate(count, value, {
      duration: 1.4,
      delay: 0.3,
      ease: [0.16, 1, 0.3, 1],
    });
    return controls.stop;
  }, [count, value]);

  return <motion.span>{rounded}</motion.span>;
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
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        {tickerA} <span className="normal-case">vs</span> {tickerB}
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <span className="font-serif text-[5.5rem] font-normal leading-none tracking-tight text-foreground sm:text-[7rem] lg:text-[8rem]">
          <AnimatedPercent value={percent} />
          <span className="text-3xl font-normal text-muted-foreground sm:text-4xl">%</span>
        </span>
        <span
          className={`mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${styles.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
          {label}
        </span>
      </div>

      <p className="mt-2 text-sm font-medium text-muted-foreground">
        {sharedHoldings.length} shared holdings
      </p>

      <div className="mt-8 max-w-sm">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-border">
          <motion.div
            className={`h-full rounded-full bg-gradient-to-r ${styles.bar}`}
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 1.1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          />
          <span className="absolute inset-y-0 w-px bg-background" style={{ left: "25%" }} />
          <span className="absolute inset-y-0 w-px bg-background" style={{ left: "50%" }} />
        </div>
      </div>

      <p className="mt-8 max-w-md text-base leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
