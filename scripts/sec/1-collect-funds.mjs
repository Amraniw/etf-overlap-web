// Step 1: download the latest public N-PORT filing of every US ETF with at
// least $100M in net assets. Safe to stop and restart: finished funds are skipped.
//   node --env-file=.env.local scripts/sec/1-collect-funds.mjs [TICKER ...]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inParallel, secFetch } from "./client.mjs";
import { parseHeader, parseHoldings } from "./nport.mjs";

const LISTS = "fixtures/raw/sec-lists";
const OUT = "fixtures/raw/sec-funds";
const MIN_NET_ASSETS = 100e6;
mkdirSync(LISTS, { recursive: true });
mkdirSync(OUT, { recursive: true });

async function list(name) {
  const file = `${LISTS}/${name}.json`;
  if (!existsSync(file)) {
    writeFileSync(file, await (await secFetch(`https://www.sec.gov/files/${name}.json`)).text());
  }
  return JSON.parse(readFileSync(file, "utf8")).data;
}

// Mutual fund tickers are five letters ending in X; the rest trade like stocks.
// The SEC writes a few of them in lowercase.
const funds = (await list("company_tickers_mf"))
  .map(([cik, series, id, ticker]) => [cik, series, id, String(ticker ?? "").toUpperCase()])
  .filter(([, , , ticker]) => /^[A-Z0-9-]+$/.test(ticker) && !/^[A-Z]{4}X$/.test(ticker))
  .map(([, series, , ticker]) => ({ ticker, filer: series, name: "" }));
// A few of the oldest ETFs (SPY, DIA, MDY) are trusts, listed among companies.
for (const [cik, name, ticker] of await list("company_tickers_exchange")) {
  if (/\bETF\b|\bSPDR\b/i.test(name)) funds.push({ ticker, filer: cik, name });
}

const wanted = new Set(process.argv.slice(2));
const todo = funds.filter(
  ({ ticker }) => (wanted.size === 0 || wanted.has(ticker)) && !existsSync(`${OUT}/${ticker}.json`)
);
console.log(`${funds.length} exchange-traded funds listed, ${todo.length} to check`);

// Reads only as much as needed to learn the date and size.
async function download(url) {
  const response = await secFetch(url);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let xml = "";
  let header = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    xml += decoder.decode(value, { stream: true });
    if (!header && /<\/(?:\w+:)?netAssets>/.test(xml)) {
      header = parseHeader(xml);
      if (header.netAssets < MIN_NET_ASSETS && wanted.size === 0) {
        await reader.cancel();
        return { header, holdings: null };
      }
    }
  }
  header ??= parseHeader(xml);
  return { header, holdings: parseHoldings(xml) };
}

async function collect({ ticker, filer, name }) {
  const feed = await (
    await secFetch(
      `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${filer}&type=NPORT-P&count=10&output=atom`
    )
  ).text();
  const filings = [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => ({
    form: entry.match(/<filing-type>(.*?)</)?.[1],
    filed: entry.match(/<filing-date>(.*?)</)?.[1],
    href: entry.match(/<filing-href>(.*?)</)?.[1],
  }));
  // The newest original report, plus any correction filed after it.
  const original = filings.findIndex((filing) => filing.form === "NPORT-P");
  const candidates = filings.slice(0, original + 1).filter((filing) => filing.href);
  if (candidates.length === 0) return { ticker, name, status: "no-filing" };

  let best = null;
  for (const filing of candidates) {
    const folder = filing.href.slice(0, filing.href.lastIndexOf("/"));
    const { header, holdings } = await download(`${folder}/primary_doc.xml`);
    if (!best || header.date > best.date) {
      best = { ...header, holdings, filed: filing.filed, source: filing.href };
    }
  }
  return {
    ticker,
    filer,
    ...best,
    name: best.series || name || best.registrant,
    status: best.holdings ? "ok" : "small",
  };
}

const started = Date.now();
const tally = { ok: 0, small: 0, "no-filing": 0, failed: 0 };
await inParallel(todo, 24, async (fund) => {
  try {
    const result = await collect(fund);
    writeFileSync(`${OUT}/${fund.ticker}.json`, JSON.stringify(result));
    tally[result.status] += 1;
  } catch (error) {
    tally.failed += 1;
    console.error(fund.ticker, error.message);
  }
  const done = Object.values(tally).reduce((a, b) => a + b, 0);
  if (done % 250 === 0) {
    console.log(done, JSON.stringify(tally), `${Math.round((Date.now() - started) / 1000)}s`);
  }
});
console.log("done", JSON.stringify(tally));
if (tally.failed > 0) process.exitCode = 1;
