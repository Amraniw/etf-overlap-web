import type { EtfProfile, Holding, SectorAllocation } from "./types";

const ALPHA_VANTAGE_URL = "https://www.alphavantage.co/query";

interface AlphaVantageHolding {
  symbol: string;
  description: string;
  weight: string;
}

interface AlphaVantageSector {
  sector: string;
  weight: string;
}

interface AlphaVantageEtfProfileResponse {
  holdings?: AlphaVantageHolding[];
  sectors?: AlphaVantageSector[];
}

// Alpha Vantage returns weights as fractions (e.g. "0.072"); the rest of
// this app works in percentage points (7.2), matching the Python CLI.
function toPercentagePoints(rawWeight: string): number {
  return Math.round(parseFloat(rawWeight) * 100 * 100) / 100;
}

export async function getEtfProfile(ticker: string): Promise<EtfProfile> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    throw new Error("ALPHA_VANTAGE_API_KEY is not set.");
  }

  const url = new URL(ALPHA_VANTAGE_URL);
  url.searchParams.set("function", "ETF_PROFILE");
  url.searchParams.set("symbol", ticker);
  url.searchParams.set("apikey", apiKey);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Alpha Vantage request failed for "${ticker}" with status ${response.status}.`
    );
  }

  const data: AlphaVantageEtfProfileResponse = await response.json();

  if (!data.holdings || !data.sectors) {
    throw new Error(`ETF data could not be found for "${ticker}".`);
  }

  const holdings: Holding[] = data.holdings.map((holding) => ({
    symbol: holding.symbol,
    description: holding.description,
    weight: toPercentagePoints(holding.weight),
  }));

  const sectors: SectorAllocation = {};
  for (const sector of data.sectors) {
    sectors[sector.sector] = toPercentagePoints(sector.weight);
  }

  return {
    ticker,
    holdings,
    sectors,
  };
}
