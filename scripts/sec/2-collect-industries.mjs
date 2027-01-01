// Step 2: look up the SEC industry code of every company the funds hold.
// Safe to stop and restart.
//   node --env-file=.env.local scripts/sec/2-collect-industries.mjs
import { writeFileSync } from "node:fs";
import { inParallel, secFetch } from "./client.mjs";
import { loadSicCodes, resolveSecurities } from "./securities.mjs";

const codes = loadSicCodes();
const save = () => writeFileSync("fixtures/raw/sec-lists/sic.json", JSON.stringify(codes));
const ciks = new Set([...resolveSecurities().values()].map(({ cik }) => cik).filter(Boolean));
const todo = [...ciks].filter((cik) => !(cik in codes));
console.log(`${ciks.size} companies, ${todo.length} to look up`);

let done = 0;
await inParallel(todo, 24, async (cik) => {
  try {
    const url = `https://data.sec.gov/submissions/CIK${String(cik).padStart(10, "0")}.json`;
    // Only the start of the reply is needed; the rest is the filing history.
    const response = await secFetch(url);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    let match = null;
    while (!match) {
      const { done: finished, value } = await reader.read();
      if (finished) break;
      text += decoder.decode(value, { stream: true });
      match = text.match(/"sic":"?(\d*)"?/);
    }
    await reader.cancel();
    codes[cik] = match?.[1] ?? "";
  } catch (error) {
    console.error(cik, error.message);
  }
  if (++done % 500 === 0) {
    save();
    console.log(done);
  }
});
save();
console.log("done", Object.keys(codes).length);
