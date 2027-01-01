interface ResultSkeletonProps {
  tickerA: string;
  tickerB: string;
}

const Block = ({ className }: { className: string }) => (
  <div className={`rounded-full bg-line ${className}`} />
);

// Stands in for the result, in the same places, when an answer takes a moment.
export default function ResultSkeleton({ tickerA, tickerB }: ResultSkeletonProps) {
  return (
    <div className="min-h-[36rem]">
      <p className="type-title text-2xl sm:text-3xl">
        Comparing {tickerA} and {tickerB}
      </p>
      <div className="animate-pulse motion-reduce:animate-none" aria-hidden="true">
        <Block className="mt-8 h-20 w-56 sm:h-32 sm:w-96" />
        <Block className="mt-10 h-5 w-full sm:mt-12 sm:h-6" />
        <div className="mt-16 border-t border-line">
          {["w-40", "w-32", "w-44", "w-36"].map((width) => (
            <div key={width} className="flex items-center justify-between border-b border-line py-6">
              <Block className={`h-4 ${width}`} />
              <Block className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
