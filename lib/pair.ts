// A comparison's own address, such as /compare/voo-vti.

const PREFIX = "/compare/";

export const HOME_TITLE = "ETF Overlap Analyzer";

export function pairPath(tickerA: string, tickerB: string): string {
  return `${PREFIX}${tickerA}-${tickerB}`.toLowerCase();
}

// Reads the last part of the address. No ETF ticker contains a hyphen.
export function parsePair(slug: string): [string, string] | null {
  let text = slug;
  try {
    text = decodeURIComponent(slug);
  } catch {
    return null;
  }
  const match = text.match(/^([^\s/-]{1,10})-([^\s/-]{1,10})$/);
  return match ? [match[1].toUpperCase(), match[2].toUpperCase()] : null;
}

export function pairFromPath(path: string): [string, string] | null {
  return path.startsWith(PREFIX) ? parsePair(path.slice(PREFIX.length)) : null;
}

export function pairTitle(tickerA: string, tickerB: string, weightedOverlap: number): string {
  return `${tickerA} vs ${tickerB}: ${weightedOverlap.toFixed(1)}% overlap`;
}
