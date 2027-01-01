// Decides, from a fund's own filing, when an overlap score would mislead. Names
// are never used: plenty of leveraged funds don't say so in theirs.
import { isStockLike } from "./securities.mjs";

// Contracts worth more than this share of a fund mean its stocks no longer say
// what it follows. In the 2026 filings no ordinary fund was above 11%, and no
// leveraged one below 24%.
export const MAX_CONTRACTS = 20;
// The same limit for bets against stocks, and for stocks bought with borrowed money.
export const MAX_SHORT = 20;
export const MAX_STOCKS = 120;
// Below this, the part we can't see could move a score by more than 20 points,
// nearly the width of a whole label (Low, Moderate and High are 25 apart).
export const MIN_MATCHED = 80;

// Roughly how many of each currency make one US dollar. Only used to size
// contracts against the limit above, so it doesn't need to be exact.
const PER_DOLLAR = {
  USD: 1, CAD: 1.4, JPY: 155, EUR: 0.86, AUD: 1.52, GBP: 0.75, KRW: 1450, CHF: 0.8, BRL: 5.5,
  ZAR: 17, HKD: 7.8, SGD: 1.3, MXN: 18.5, PLN: 3.6, SEK: 9.5, DKK: 6.4, MYR: 4.2, CNY: 7.1,
  CNH: 7.1, TWD: 32, INR: 88, THB: 32, ILS: 3.5, NOK: 10, NZD: 1.7, TRY: 42, IDR: 16500, HUF: 330,
  CZK: 21, CLP: 950, COP: 4000,
};

// Futures and swaps, at the full amount they follow. Currency contracts only
// protect foreign stocks from exchange rates. Options are left out because the
// share counts and prices funds report for them can't be relied on.
function contractSize(fund) {
  let dollars = 0;
  for (const { contract } of fund.holdings) {
    if (!contract?.notional || contract.market === "DFE") continue;
    if (!/^(FUT|SWP|OTH)$/.test(contract.kind)) continue;
    const rate = PER_DOLLAR[contract.currency || "USD"];
    if (!rate) throw new Error(`Add ${contract.currency} to PER_DOLLAR in no-score.mjs`);
    dollars += Math.abs(contract.notional) / rate;
  }
  return fund.netAssets > 0 ? (dollars / fund.netAssets) * 100 : 0;
}

// What a fund's filing says about how it invests, as shares of its value.
export function measure(fund) {
  const sum = (holdings) => holdings.reduce((total, { weight }) => total + (weight ?? 0), 0);
  const stocks = fund.holdings.filter(isStockLike);
  return {
    stocks: sum(stocks.filter(({ weight }) => weight > 0)),
    short: -sum(stocks.filter(({ weight }) => weight < 0)),
    contracts: contractSize(fund),
    inFunds: sum(stocks.filter(({ issuer }) => issuer === "RF")),
    // Notes that pay income from options instead of following the stocks.
    inNotes: sum(fund.holdings.filter(({ asset }) => asset === "SN")),
    // Some funds report what they owe on these as a positive number.
    callsSold: sum(
      fund.holdings
        .filter(({ contract }) => contract?.kind === "OPT" && /^writ/i.test(contract.side) && /^call/i.test(contract.option))
        .map(({ weight }) => ({ weight: Math.abs(weight ?? 0) }))
    ),
  };
}

// The reason, followed by the figures that explain it. Null when a score is fair.
export function whyNoScore(fund) {
  const { stocks, short, contracts, inFunds } = measure(fund);
  const whole = (...values) => values.map(Math.round);
  if (contracts > MAX_CONTRACTS) return ["contracts", ...whole(stocks, contracts)];
  if (stocks === 0) return ["no-stocks"];
  if (short > MAX_SHORT) return ["short", ...whole(short)];
  if (inFunds > 50) return ["funds"];
  if (stocks > MAX_STOCKS) return ["borrows", ...whole(stocks)];
  // Rounded down, so nobody reads that 80% is below 80%.
  if (stocks < MIN_MATCHED) return ["match", Math.floor(stocks)];
  return null;
}
