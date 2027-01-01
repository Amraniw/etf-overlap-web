// Saves each fund's latest public N-PORT filing to fixtures/raw/sec (git-ignored).
//
// The SEC requires automated tools to send a contact address. Set it yourself in
// .env.local as SEC_CONTACT_EMAIL, then run:
//   node --env-file=.env.local scripts/fetch-sec-nport.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const contact = process.env.SEC_CONTACT_EMAIL;
if (!contact) {
  console.error("Set SEC_CONTACT_EMAIL in .env.local first.");
  process.exit(1);
}

const TICKERS = ["VOO", "VTI", "SPY", "VUG", "QQQ", "ARKK"];
// SPY and QQQ may be missing from the SEC's mutual fund list, so their filer
// numbers are the fallback.
const FALLBACK_CIK = { SPY: 884394, QQQ: 1067839 };
const DIR = "fixtures/raw/sec";
mkdirSync(DIR, { recursive: true });

async function get(url) {
  // The SEC allows 10 requests a second; this stays well below it.
  await new Promise((resolve) => setTimeout(resolve, 300));
  const response = await fetch(url, {
    headers: { "User-Agent": `etf-research-script ${contact}` },
  });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return response.text();
}

const funds = JSON.parse(await get("https://www.sec.gov/files/company_tickers_mf.json"));
const column = Object.fromEntries(funds.fields.map((name, index) => [name, index]));

for (const ticker of TICKERS) {
  try {
    const row = funds.data.find((item) => item[column.symbol] === ticker);
    const filer = row?.[column.seriesId] ?? FALLBACK_CIK[ticker];
    if (!filer) throw new Error("no SEC filer found");

    const feed = await get(
      `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${filer}&type=NPORT-P&count=10&output=atom`
    );
    const filings = [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => ({
      filed: entry.match(/<filing-date>(.*?)</)?.[1],
      href: entry.match(/<filing-href>(.*?)</)?.[1],
    }));
    const latest = filings.find((filing) => filing.href);
    if (!latest) throw new Error("no N-PORT filings listed");

    const folder = latest.href.slice(0, latest.href.lastIndexOf("/"));
    const xml = await get(`${folder}/primary_doc.xml`);
    writeFileSync(`${DIR}/${ticker}.xml`, xml);
    writeFileSync(
      `${DIR}/${ticker}.meta.json`,
      JSON.stringify({ ticker, filer, filed: latest.filed, source: latest.href }, null, 2)
    );
    console.log(ticker, "filed", latest.filed, `${(xml.length / 1e6).toFixed(1)} MB`);
  } catch (error) {
    console.error(ticker, "failed:", error.message);
  }
}
