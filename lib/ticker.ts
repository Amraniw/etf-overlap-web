// What people type into the form, checked before asking the server.

// Yahoo Finance-style endings for exchanges outside the US.
const CANADA = new Set(["TO", "NE", "V", "CN"]);
const ELSEWHERE = new Set([
  "L", "AX", "DE", "F", "PA", "AS", "MI", "SW", "MC", "ST", "OL", "CO", "HE", "BR", "LS", "VI",
  "IR", "HK", "T", "KS", "KQ", "TW", "SI", "NZ", "NS", "BO", "SA", "MX", "JO", "TA",
]);

// SEC lists write BRK.B and BRK/B as BRK-B.
export function normalizeTicker(value: string): string {
  return value.trim().toUpperCase().replace(/[./]/g, "-");
}

// Returns what is wrong with a ticker in plain words, or null when it looks fine.
export function tickerProblem(value: string): string | null {
  const ticker = value.trim().toUpperCase();
  if (!ticker) return "Enter a ticker in both boxes, such as SPY and VUG.";

  const suffix = ticker.match(/^[A-Z0-9-]+[.:]([A-Z]{1,2})$/)?.[1];
  if (suffix && CANADA.has(suffix)) {
    return `${ticker} trades in Canada, and we only cover ETFs listed in the US so far.`;
  }
  if (suffix && ELSEWHERE.has(suffix)) {
    return `${ticker} trades outside the US, and we only cover ETFs listed in the US so far.`;
  }
  if (!/^[A-Z0-9][A-Z0-9-]{0,9}$/.test(normalizeTicker(ticker))) {
    return `We couldn't find “${value.trim().slice(0, 40)}”. Choose a fund from the list, or enter its ticker, such as SPY.`;
  }
  return null;
}
