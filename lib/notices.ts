import type { EtfProfile } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
// Reports are quarterly and published about two months later, so up to roughly
// five months old is normal.
const OLD_AFTER_DAYS = 200;
// Cash and rounding explain a few percent; more than that is worth saying.
const ENOUGH_IDENTIFIED = 95;
const BORROWS_ABOVE = 110;

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function getNotices(a: EtfProfile, b: EtfProfile, now = Date.now()): string[] {
  const notices: string[] = [];

  if (a.date !== b.date) {
    notices.push(
      `These holdings are from different days: ${a.ticker} from ${formatDate(a.date)} and ${b.ticker} from ${formatDate(b.date)}. Prices moved in between, so the score is less exact.`
    );
  }

  for (const fund of [a, b]) {
    const identified = fund.holdings.reduce((sum, holding) => sum + Math.max(0, holding.weight), 0);
    if (identified < ENOUGH_IDENTIFIED) {
      notices.push(
        `We can only match ${identified.toFixed(0)}% of ${fund.ticker}. The rest is cash, contracts or private holdings, so the real overlap could be higher.`
      );
    }
    if (identified > BORROWS_ABOVE) {
      notices.push(
        `The stocks in ${fund.ticker} add up to ${identified.toFixed(0)}% of its value, usually because it borrows to invest. That can make the overlap look higher.`
      );
    }
    if (fund.sellsCalls) {
      notices.push(
        `${fund.ticker} also sells call options, which gives up some of its stocks' gains. The score compares only the stocks, so ${fund.ticker} can perform very differently from a fund with the same holdings.`
      );
    }
    if (fund.inNotes > 0) {
      notices.push(
        `${fund.inNotes.toFixed(0)}% of ${fund.ticker} is in notes that pay income from options instead of following stocks, so it can perform very differently from a fund with the same holdings.`
      );
    }
    if (fund.inFunds >= 20) {
      notices.push(
        `${fund.ticker} holds ${fund.inFunds.toFixed(0)}% of its money in other funds. We compare those funds by name, not the companies inside them.`
      );
    }
    if (now - Date.parse(fund.date) > OLD_AFTER_DAYS * DAY_MS) {
      notices.push(
        `The holdings for ${fund.ticker} are from ${formatDate(fund.date)}, so they may be out of date.`
      );
    }
  }

  return notices;
}
