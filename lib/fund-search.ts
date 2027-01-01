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

// Finds funds by ticker or by words in the name. Expects the largest funds
// first and keeps that order among equally good matches.
export function searchFunds(funds: FundEntry[], query: string, limit: number): FundEntry[] {
  const text = plain(query);
  if (!text) return [];
  const words = text.split(" ");
  const compact = text.replaceAll(" ", "").toUpperCase();

  const ranked: FundEntry[][] = [[], [], []];
  for (const fund of funds) {
    const [ticker, name] = fund;
    if (ticker === compact) ranked[0].push(fund);
    else if (ticker.startsWith(compact)) ranked[1].push(fund);
    else {
      const nameWords = plain(name).split(" ");
      // Each word must match, and a ticker counts as one: "vanguard voo".
      const matches = words.every(
        (word) => ticker === word.toUpperCase() || nameWords.some((part) => part.startsWith(word))
      );
      if (matches) ranked[2].push(fund);
    }
  }
  return ranked.flat().slice(0, limit);
}
