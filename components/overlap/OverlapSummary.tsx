import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, type ReactNode, type Ref } from "react";

interface OverlapSummaryProps {
  tickerA: string;
  tickerB: string;
  weightedOverlap: number;
  sharedCount: number;
  // Says where the figures come from when they are not the visitor's own.
  note?: string;
  // Shown across from the heading.
  action?: ReactNode;
  // Receives focus when a new result arrives.
  headingRef?: Ref<HTMLHeadingElement>;
}

type OverlapTone = "success" | "warning" | "danger";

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

const TONE_MEANING: Record<OverlapTone, string> = {
  success: "Low means under 25%.",
  warning: "Moderate means 25% to 50%.",
  danger: "High means 50% or more.",
};

export default function OverlapSummary({
  tickerA,
  tickerB,
  weightedOverlap,
  sharedCount,
  note,
  action,
  headingRef,
}: OverlapSummaryProps) {
  const percent = Math.min(100, Math.max(0, weightedOverlap));
  const { tone, label } = classifyOverlap(percent);

  // One value drives both the number and the bars, so they always agree.
  // The example is complete from the start; only a fresh result counts up.
  const isExample = Boolean(note);
  const shown = useMotionValue(isExample ? percent : 0);
  const shownText = useTransform(shown, (latest) => latest.toFixed(1));
  // Both bars are the same length and together span the full width, so when
  // they share a fraction p each one is 1 / (2 - p) of that width.
  const barWidth = useTransform(shown, (latest) => `${100 / (2 - latest / 100)}%`);
  const sharedWidth = useTransform(shown, (latest) => `${latest / (2 - latest / 100)}%`);
  const sharedLeft = useTransform(
    shown,
    (latest) => `${100 - 100 / (2 - latest / 100)}%`
  );

  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion || isExample) {
      shown.set(percent);
      return;
    }
    const controls = animate(shown, percent, {
      duration: 1.4,
      delay: 0.2,
      ease: [0.16, 1, 0.3, 1],
    });
    return controls.stop;
  }, [shown, percent, reduceMotion, isExample]);

  const description =
    tone === "danger"
      ? `${tickerA} and ${tickerB} overlap significantly, so holding both may not meaningfully reduce risk.`
      : tone === "warning"
        ? `${tickerA} and ${tickerB} share a moderate amount of overlap. Some diversification benefit remains, but real correlation exists.`
        : `${tickerA} and ${tickerB} share relatively little overlap, so holding both can meaningfully improve diversification.`;

  return (
    <section aria-label={`${tickerA} and ${tickerB} overlap`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
        <h2 ref={headingRef} tabIndex={-1} className="type-title text-2xl outline-none sm:text-3xl">
          {tickerA} and {tickerB}
        </h2>
        {note && <p className="text-sm text-muted sm:text-base">{note}</p>}
        {action}
      </div>

      <div className="mt-6 grid gap-x-16 gap-y-10 sm:mt-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
        <p className="relative text-[5.25rem] font-normal leading-[0.9] tracking-[-0.04em] sm:text-[8.5rem] xl:text-[10rem]">
          {/* Holds the final width, so nothing moves while the number counts up. */}
          <span className="invisible" aria-hidden="true">
            {percent.toFixed(1)}%
          </span>
          <span className="absolute left-0 top-0 whitespace-nowrap" aria-hidden="true">
            <motion.span>{shownText}</motion.span>%
          </span>
          <span className="sr-only">{percent.toFixed(1)}% overlap</span>
        </p>
        <div>
          <p className="type-title text-xl sm:text-2xl">{label}</p>
          <p className="mt-3 max-w-[34rem] text-base leading-relaxed text-muted sm:text-lg">
            {description} {TONE_MEANING[tone]}
          </p>
        </div>
      </div>

      <div className="mt-10 sm:mt-12" aria-hidden="true">
        <div className="relative h-5 overflow-hidden rounded-full sm:h-6">
          <motion.div className="absolute inset-y-0 left-0 bg-fund-a" style={{ width: barWidth }} />
          <motion.div className="absolute inset-y-0 right-0 bg-fund-b" style={{ width: barWidth }} />
          <motion.div
            className="absolute inset-y-0 bg-shared"
            style={{ left: sharedLeft, width: sharedWidth }}
          />
        </div>
        <div className="mt-3 grid grid-cols-3 text-sm font-medium sm:text-base">
          <span>Only {tickerA}</span>
          <span className="text-center">{sharedCount === 0 ? "" : "In both"}</span>
          <span className="text-right">Only {tickerB}</span>
        </div>
      </div>
      <p className="sr-only">
        {tickerA} and {tickerB} share {sharedCount} holdings.
      </p>
    </section>
  );
}
