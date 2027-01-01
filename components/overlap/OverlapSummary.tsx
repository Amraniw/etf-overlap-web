import { useEffect, useState, type ReactNode, type Ref } from "react";

interface OverlapSummaryProps {
  tickerA: string;
  tickerB: string;
  weightedOverlap: number;
  sharedCount: number;
  // The result in a few plain sentences.
  takeaway: string[];
  // Counts up from zero, for a result someone just asked for. Otherwise the
  // score is complete from the start, even before the page has loaded fully.
  countUp?: boolean;
  // Says where the figures come from when they are not the visitor's own.
  note?: string;
  // Shown across from the heading.
  action?: ReactNode;
  // Receives focus when a new result arrives.
  headingRef?: Ref<HTMLHeadingElement>;
}

type OverlapTone = "success" | "warning" | "danger";

// Same limits as lib/takeaway.ts, so the label and the sentences agree.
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

const COUNT_MS = 1400;

function useCountUp(goal: number, enabled: boolean): number {
  const [moving, setMoving] = useState(
    () => enabled && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!moving) return;
    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / COUNT_MS);
      setValue(goal * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame = requestAnimationFrame(step);
      else setMoving(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [goal, moving]);

  return moving ? value : goal;
}

export default function OverlapSummary({
  tickerA,
  tickerB,
  weightedOverlap,
  sharedCount,
  takeaway,
  countUp = false,
  note,
  action,
  headingRef,
}: OverlapSummaryProps) {
  const percent = Math.min(100, Math.max(0, weightedOverlap));
  const { tone, label } = classifyOverlap(percent);

  // One value drives both the number and the bars, so they always agree.
  const shown = useCountUp(percent, countUp);
  // Both bars are the same length and together span the full width, so when
  // they share a fraction p each one is 1 / (2 - p) of that width.
  const barWidth = 100 / (2 - shown / 100);
  const sharedWidth = (shown / 100) * barWidth;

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
            {shown.toFixed(1)}%
          </span>
          <span className="sr-only">{percent.toFixed(1)}% overlap</span>
        </p>
        <div>
          <p className="type-title text-xl sm:text-2xl">{label}</p>
          <p className="mt-3 max-w-[34rem] text-base leading-relaxed sm:text-lg">
            {takeaway.join(" ")}
          </p>
          <p className="mt-4 max-w-[34rem] text-sm leading-relaxed text-muted">
            {TONE_MEANING[tone]} This describes the two funds. It is not financial advice.
          </p>
        </div>
      </div>

      <div className="mt-10 sm:mt-12" aria-hidden="true">
        <div className="relative h-5 overflow-hidden rounded-full sm:h-6">
          <div className="absolute inset-y-0 left-0 bg-fund-a" style={{ width: `${barWidth}%` }} />
          <div className="absolute inset-y-0 right-0 bg-fund-b" style={{ width: `${barWidth}%` }} />
          <div
            className="absolute inset-y-0 bg-shared"
            style={{ left: `${100 - barWidth}%`, width: `${sharedWidth}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-3 text-sm font-medium sm:text-base">
          <span>Only {tickerA}</span>
          <span className="text-center">{sharedCount === 0 ? "" : "In both"}</span>
          <span className="text-right">Only {tickerB}</span>
        </div>
      </div>
      <p className="sr-only">
        {tickerA} and {tickerB} share {sharedCount.toLocaleString("en-US")} holdings.
      </p>
    </section>
  );
}
