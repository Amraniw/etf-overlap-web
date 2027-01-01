export type FundEntry = [ticker: string, name: string];

// "S&P 500", "s and p 500" and "sp500" are all typed for the same thing.
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/\bs\s*(?:&|and)\s*p\b/g, "sp")
    .replace(/\bsp\s*(\d)/g, "sp $1")
    .replace(/\bu\.s\.a?\.?/g, "us")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// The plain fund for each well-known index, in the order to offer them. Dozens
// of other names mention these indexes, and VOO and QQQ's own names don't.
const INDEX_FUNDS: Array<[index: string, tickers: string[]]> = [
  ["S&P 500", ["SPY", "VOO", "IVV"]],
  ["Nasdaq 100", ["QQQ", "QQQM"]],
  ["Dow Jones Industrial Average", ["DIA"]],
  ["Russell 2000", ["IWM", "VTWO"]],
];
const indexRank = new Map<string, { words: string[]; rank: number }>();
for (const [index, tickers] of INDEX_FUNDS) {
  tickers.forEach((ticker, rank) => indexRank.set(ticker, { words: plain(index).split(" "), rank }));
}

const startWith = (parts: string[], word: string) => parts.some((part) => part.startsWith(word));

// Finds funds by ticker or by words in the name. Expects the largest funds
// first and keeps that order among equally good matches.
export function searchFunds(funds: FundEntry[], query: string, limit: number): FundEntry[] {
  const text = plain(query);
  if (!text) return [];
  const words = text.split(" ");
  const compact = text.replaceAll(" ", "").toUpperCase();

  // Nobody types "s&p" or "nasdaq 100" looking for the start of a ticker.
  const isWords = /[^a-z]/i.test(query.trim());

  const exact: FundEntry[] = [];
  const tickers: FundEntry[] = [];
  const indexFunds: FundEntry[] = [];
  const named: FundEntry[] = [];
  for (const fund of funds) {
    const [ticker, name] = fund;
    const index = indexRank.get(ticker);
    const isIndexFund = index && words.every((word) => startWith(index.words, word));
    if (ticker === compact) exact.push(fund);
    else if (isIndexFund && isWords) indexFunds.push(fund);
    else if (ticker.startsWith(compact)) tickers.push(fund);
    else if (isIndexFund) indexFunds.push(fund);
    else {
      const nameWords = [...plain(name).split(" "), ...(index?.words ?? [])];
      // Each word must match, and a ticker counts as one: "vanguard voo".
      const matches = words.every(
        (word) => ticker === word.toUpperCase() || startWith(nameWords, word)
      );
      if (matches) named.push(fund);
    }
  }
  indexFunds.sort(([a], [b]) => indexRank.get(a)!.rank - indexRank.get(b)!.rank);
  return [exact, ...(isWords ? [indexFunds, tickers] : [tickers, indexFunds]), named].flat().slice(0, limit);
}
