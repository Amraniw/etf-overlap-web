// Works out a ticker and a company for each security, using only SEC data.
// Some fund companies include tickers in their filings; funds that leave them
// out are matched through the security's ISIN.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const FUNDS = "fixtures/raw/sec-funds";
const LISTS = "fixtures/raw/sec-lists";

export function* savedFunds() {
  for (const file of readdirSync(FUNDS)) yield JSON.parse(readFileSync(`${FUNDS}/${file}`, "utf8"));
}

export const companyList = () =>
  JSON.parse(readFileSync(`${LISTS}/company_tickers_exchange.json`, "utf8")).data.map(
    ([cik, name, ticker]) => ({ cik, name, ticker })
  );

// Debt, and cash parked in money market funds (STIV). Two funds using the same
// cash account do not overlap in any way that matters here.
const NOT_STOCK = /^(DBT|ABS|LON|SN$|RA$|STIV)/;
const sumOf = (holdings) => holdings.reduce((total, holding) => total + (holding.weight ?? 0), 0);

// This app compares the companies two funds own, so bond funds are left out.
export const isBondFund = (fund) =>
  sumOf(fund.holdings.filter((holding) => /^(DBT|ABS|LON)/.test(holding.asset))) > 50;
// Some funds report their cash account as if it were an ordinary holding.
const CASH_FUND = /money market|central cash|0-3 month treasury/i;
export const isStockLike = (holding) =>
  Boolean(holding.isin) && !NOT_STOCK.test(holding.asset) && !CASH_FUND.test(holding.name);

// "APPLE INC." and "Apple Inc" both become "APPLE".
export function companyKey(name) {
  return name
    .toUpperCase()
    // Notes some filers add: "Allstate Corp/The", "ALPHABET INC /CA/".
    .replace(/\s*\/[A-Z ]{2,}\/?$/, "")
    .replace(/\.COM\b/g, " COM")
    .replace(/[.,'’]/g, "")
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\b(THE|INC|INCORPORATED|CORP|CORPORATION|CO|COMPANY|LTD|LIMITED|PLC|NV|SA|AG|SE|LP|LLC|HOLDINGS?|GROUP|CLASS [A-Z]|CL [A-Z]|NEW|DE|COM)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const cleanTicker = (ticker) =>
  ticker.replace(/\s+(US|UN|UW|UQ|UR|UA|EQUITY).*$/, "").replace(/[./\s]+/g, "-");

const winner = (votes) => [...votes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
const vote = (table, key, value) => {
  if (!table.has(key)) table.set(key, new Map());
  table.get(key).set(value, (table.get(key).get(value) ?? 0) + 1);
};

export function resolveSecurities() {
  const companies = companyList();
  const byTicker = new Map(companies.map((company) => [company.ticker, company]));
  const byName = new Map();
  for (const company of companies) {
    const key = companyKey(company.name);
    if (!key) continue;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(company);
  }

  const names = new Map();
  const tickers = new Map();
  const leis = new Map();
  for (const fund of savedFunds()) {
    if (!fund.holdings || isBondFund(fund)) continue;
    for (const holding of fund.holdings) {
      if (!isStockLike(holding)) continue;
      vote(names, holding.isin, holding.name || holding.title);
      if (holding.lei) vote(leis, holding.isin, holding.lei);
      const ticker = cleanTicker(holding.ticker);
      if (byTicker.has(ticker)) vote(tickers, holding.isin, ticker);
    }
  }

  const securities = new Map();
  const cikByLei = new Map();
  for (const [isin, votes] of names) {
    // Prefer a name that isn't all capitals, if any fund wrote one.
    const readable = new Map([...votes].filter(([name]) => /[a-z]/.test(name)));
    const name = winner(readable.size > 0 ? readable : votes);
    let ticker = tickers.has(isin) ? winner(tickers.get(isin)) : null;
    let cik = null;

    // A ticker from a filing only counts when the company's name agrees, since
    // a foreign ticker can look the same as an unrelated US one.
    const sameName = new Set([...votes.keys()].map(companyKey));
    const company = ticker ? byTicker.get(ticker) : null;
    const related = (a, b) => a && b && (a.split(" ")[0] === b.split(" ")[0]);
    if (company && [...sameName].some((key) => related(key, companyKey(company.name)))) {
      cik = company.cik;
    } else {
      ticker = null;
      const matches = [...sameName].flatMap((key) => byName.get(key) ?? []);
      const ciks = new Set(matches.map((match) => match.cik));
      if (ciks.size === 1) {
        cik = matches[0].cik;
        // Only a company with one ticker: otherwise the share class is a guess.
        // And only US-style ISINs, since a foreign listing is another security.
        // Preferred shares, warrants, units and rights don't count as classes.
        const options = new Set(
          matches.map((match) => match.ticker).filter((item) => !/-(P[A-Z]?|WT[A-Z]?|WS|U|UN|R|RI)$/.test(item))
        );
        if (options.size === 1 && !isForeignListing(isin, matches[0])) ticker = [...options][0];
      }
    }
    const lei = leis.has(isin) ? winner(leis.get(isin)) : null;
    if (cik && lei) cikByLei.set(lei, cik);
    securities.set(isin, { name, ticker, cik, lei });
  }
  // Other share classes of the same company share its legal entity ID.
  for (const security of securities.values()) {
    if (!security.cik && security.lei) security.cik = cikByLei.get(security.lei) ?? null;
  }
  return securities;
}

// Ordinary shares traded abroad (say, in Tokyo) are not the US-listed receipt,
// even though the company is the same.
function isForeignListing(isin, company) {
  const canListInUs = /^(US|CA|IE|NL|CH|GB|JE|BM|KY|PR|PA|LR|MH|LU|IL|SG|CW|VG|GG|IM)/.test(isin);
  const isOverTheCounterCopy = /^[A-Z]{4}[FY]$/.test(company.ticker);
  return !canListInUs || isOverTheCounterCopy;
}

export const loadSicCodes = () =>
  existsSync(`${LISTS}/sic.json`) ? JSON.parse(readFileSync(`${LISTS}/sic.json`, "utf8")) : {};
