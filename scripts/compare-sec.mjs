// Reports what the saved N-PORT filings contain and scores the two test pairs.
// Run scripts/fetch-sec-nport.mjs first. Works offline from fixtures/raw/sec.
import { existsSync, readFileSync } from "node:fs";

const DIR = "fixtures/raw/sec";
const TICKERS = ["VOO", "VTI", "SPY", "VUG", "QQQ", "ARKK"];

const PLACEHOLDER = /^(n\/?a|none|null|0+|)$/i;
const usable = (value) => (value && !PLACEHOLDER.test(value.trim()) ? value.trim().toUpperCase() : null);

export function parseNport(xml) {
  const text = (block, tag) => block.match(new RegExp(`<(?:\\w+:)?${tag}>([^<]*)<`))?.[1];
  const attribute = (block, tag) => block.match(new RegExp(`<(?:\\w+:)?${tag}\\s+value="([^"]*)"`))?.[1];

  const holdings = [...xml.matchAll(/<(?:\w+:)?invstOrSec>([\s\S]*?)<\/(?:\w+:)?invstOrSec>/g)].map(
    ([, block]) => ({
      name: text(block, "name") ?? "",
      cusip: usable(text(block, "cusip")),
      isin: usable(attribute(block, "isin")),
      ticker: usable(attribute(block, "ticker")),
      category: text(block, "assetCat") ?? "other",
      weight: Number(text(block, "pctVal")),
    })
  );
  // repPdDate is the holdings date; repPdEnd is only the fund's fiscal year end.
  return { series: text(xml, "seriesName"), date: text(xml, "repPdDate"), holdings };
}

const sum = (items) => items.reduce((total, item) => total + item.weight, 0);

function overlap(a, b, id) {
  const index = (fund) => {
    const weights = new Map();
    for (const holding of fund.holdings) {
      if (holding[id]) weights.set(holding[id], (weights.get(holding[id]) ?? 0) + holding.weight);
    }
    return weights;
  };
  const inB = index(b);
  let score = 0;
  let shared = 0;
  for (const [key, weight] of index(a)) {
    const other = inB.get(key);
    if (other === undefined || weight < 0 || other < 0) continue;
    score += Math.min(weight, other);
    shared += 1;
  }
  return `${score.toFixed(2)}% (${shared} shared)`;
}

const funds = {};
for (const ticker of TICKERS) {
  if (!existsSync(`${DIR}/${ticker}.xml`)) {
    console.log(ticker, "no saved filing");
    continue;
  }
  const fund = parseNport(readFileSync(`${DIR}/${ticker}.xml`, "utf8"));
  const meta = JSON.parse(readFileSync(`${DIR}/${ticker}.meta.json`, "utf8"));
  funds[ticker] = fund;
  const withId = (id) => {
    const matched = fund.holdings.filter((holding) => holding[id]);
    return `${matched.length} (${sum(matched).toFixed(2)}%)`;
  };
  const invalid = fund.holdings.filter((holding) => !Number.isFinite(holding.weight)).length;
  console.log(
    `${ticker} | ${fund.series} | holdings date ${fund.date}, filed ${meta.filed}\n` +
      `   ${fund.holdings.length} holdings, total weight ${sum(fund.holdings).toFixed(2)}%, unreadable weights ${invalid}\n` +
      `   with CUSIP ${withId("cusip")}, ISIN ${withId("isin")}, ticker ${withId("ticker")}`
  );
}

for (const [a, b] of [["VOO", "VTI"], ["SPY", "VOO"]]) {
  if (!funds[a] || !funds[b]) continue;
  for (const id of ["cusip", "isin", "ticker"]) {
    console.log(`${a} vs ${b} by ${id}: ${overlap(funds[a], funds[b], id)}`);
  }
}
