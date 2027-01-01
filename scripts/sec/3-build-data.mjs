// Step 3: turn the saved filings into the compact files the site reads (data/).
// Works offline.
//   node scripts/sec/3-build-data.mjs
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { industryGroup } from "./industries.mjs";
import { companyName, fundName } from "./names.mjs";
import { companyList, isBondFund, isStockLike, loadSicCodes, resolveSecurities, savedFunds } from "./securities.mjs";

const OUT = "data";
// Funds report every quarter, so a year of silence means it closed or merged.
const OLDEST_REPORT_MS = 365 * 24 * 60 * 60 * 1000;
const sic = loadSicCodes();
const securities = resolveSecurities();
mkdirSync(`${OUT}/funds`, { recursive: true });

// Weights keep six decimals of a percent: $10 of a $1B fund.
const round = (value) => Number(value.toFixed(6));

const sizes = [];
const unavailable = {};
const industries = [];
const industryIndex = (name) => {
  if (!industries.includes(name)) industries.push(name);
  return industries.indexOf(name);
};
const used = new Set();
const written = new Set();

for (const fund of savedFunds()) {
  // US ETFs have at most four letters. Longer codes are accounts sold through
  // insurers and retirement plans, such as QCSTIX.
  if (fund.ticker.length > 4) continue;
  if (fund.status === "small") {
    unavailable[fund.ticker] = "small";
    continue;
  }
  if (!fund.holdings) {
    unavailable[fund.ticker] = "no-filing";
    continue;
  }
  if (Date.now() - Date.parse(fund.date) > OLDEST_REPORT_MS) {
    unavailable[fund.ticker] = "closed";
    continue;
  }
  if (isBondFund(fund)) {
    unavailable[fund.ticker] = "bonds";
    continue;
  }

  const weights = new Map();
  let total = 0;
  let inFunds = 0;
  let unreadable = 0;
  for (const holding of fund.holdings) {
    if (holding.weight === null) {
      unreadable += 1;
      continue;
    }
    total += holding.weight;
    if (!isStockLike(holding)) continue;
    // The same security on two lines is one position.
    weights.set(holding.isin, (weights.get(holding.isin) ?? 0) + holding.weight);
    if (holding.issuer === "RF") inFunds += holding.weight;
  }
  if (weights.size === 0) {
    unavailable[fund.ticker] = "no-stocks";
    continue;
  }

  // Scoring these by what they hold directly would show a low overlap that
  // isn't true, so they are left out instead of shown with a caveat.
  const identified = [...weights.values()].reduce((sum, weight) => sum + Math.max(0, weight), 0);
  if (inFunds > 50) {
    unavailable[fund.ticker] = "funds";
    continue;
  }
  if (identified < 50) {
    unavailable[fund.ticker] = "contracts";
    continue;
  }

  const holdings = [...weights].map(([isin, weight]) => [isin, round(weight)]);
  holdings.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  for (const [isin] of holdings) used.add(isin);

  // The prefix matters: Windows refuses files named after old devices, and PRN
  // is a real ETF.
  const file = `etf-${fund.ticker}.json`;
  written.add(file);
  writeFileSync(
    `${OUT}/funds/${file}`,
    JSON.stringify({
      ticker: fund.ticker,
      name: fundName(fund.name),
      date: fund.date,
      filed: fund.filed,
      source: fund.source,
      total: round(total),
      inFunds: round(inFunds),
      unreadable,
      holdings,
    })
  );
  sizes.push([fund.ticker, fundName(fund.name), fund.netAssets]);
}
for (const file of readdirSync(`${OUT}/funds`)) if (!written.has(file)) rmSync(`${OUT}/funds/${file}`);

const table = {};
for (const isin of [...used].sort()) {
  const { name, ticker, cik } = securities.get(isin);
  const group = cik ? industryGroup(sic[cik]) : null;
  table[isin] = [companyName(name), ticker ?? "", group ? industryIndex(group) : -1];
}
writeFileSync(`${OUT}/securities.json`, JSON.stringify({ industries, table }));

// Largest first, so a search offers the funds most people mean.
const funds = Object.fromEntries(
  sizes.sort((a, b) => b[2] - a[2]).map(([ticker, name]) => [ticker, name])
);

// Lets the site say "AAPL is a company" instead of a vague error.
const companies = {};
for (const { ticker, name } of companyList()) {
  if (!funds[ticker] && !unavailable[ticker]) companies[ticker] = companyName(name);
}
writeFileSync(`${OUT}/index.json`, JSON.stringify({ funds, unavailable, companies }));

const counts = {};
for (const reason of Object.values(unavailable)) counts[reason] = (counts[reason] ?? 0) + 1;
const dates = {};
for (const file of written) {
  const { date } = JSON.parse(readFileSync(`${OUT}/funds/${file}`, "utf8"));
  dates[date.slice(0, 7)] = (dates[date.slice(0, 7)] ?? 0) + 1;
}
console.log(`${written.size} funds, ${used.size} securities`, counts, dates);
