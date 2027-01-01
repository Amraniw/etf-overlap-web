import { formatDate } from "@/lib/notices";
import type { FundSource } from "@/lib/types";

interface DataNotesProps {
  funds: FundSource[];
  notices: string[];
}

// Where the figures come from, and anything that makes the score less exact.
export default function DataNotes({ funds, notices }: DataNotesProps) {
  return (
    <section aria-label="About this data" className="border-t border-line pt-6">
      <dl className="grid gap-x-16 gap-y-5 sm:grid-cols-2">
        {funds.map((fund) => (
          <div key={fund.ticker}>
            <dt className="text-base font-semibold">{fund.ticker}</dt>
            <dd className="mt-0.5 text-base text-muted">
              {fund.name}
              <span className="block">
                Holdings on {formatDate(fund.date)}
              </span>
              <span className="block">
                <a
                  href={fund.source}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block rounded-sm text-ink underline underline-offset-4 hover:decoration-2"
                >
                  {fund.ticker} report to the SEC
                </a>
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {notices.length > 0 && (
        <ul className="mt-6 flex flex-col gap-3 rounded-3xl bg-ground px-6 py-5 text-base leading-relaxed sm:px-8">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
