// Saves raw Alpha Vantage ETF_PROFILE responses to fixtures/raw (git-ignored).
// Usage: node scripts/fetch-alpha-vantage.mjs VOO VTI ...   (one request per ticker)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const env = readFileSync(".env.local", "utf8");
const key = (env.match(/^\s*ALPHA_VANTAGE_API_KEY\s*=\s*(.*)$/m)?.[1] ?? "")
  .trim()
  .replace(/^["']|["']$/g, "");
if (!key) throw new Error("ALPHA_VANTAGE_API_KEY is not set in .env.local");

const dir = "fixtures/raw/alpha-vantage";
mkdirSync(dir, { recursive: true });

for (const ticker of process.argv.slice(2)) {
  const url = new URL("https://www.alphavantage.co/query");
  url.searchParams.set("function", "ETF_PROFILE");
  url.searchParams.set("symbol", ticker);
  url.searchParams.set("apikey", key);
  const response = await fetch(url);
  // Provider messages can contain the key, so it is removed before anything is kept.
  const body = (await response.text()).replaceAll(key, "[key removed]");
  writeFileSync(`${dir}/${ticker}.json`, body);
  let keys = "not JSON";
  try {
    const data = JSON.parse(body);
    keys = Object.keys(data).join(", ") || "(empty object)";
  } catch {}
  console.log(ticker, response.status, `${body.length} bytes`, "| fields:", keys);
  await new Promise((resolve) => setTimeout(resolve, 1500));
}
