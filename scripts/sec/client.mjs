// A polite SEC client: one shared pace for all requests, below the SEC's limit
// of 10 a second, and it stops for good if the SEC refuses.
const contact = process.env.SEC_CONTACT_EMAIL;
if (!contact) {
  console.error("Set SEC_CONTACT_EMAIL in .env.local first. The SEC requires a contact address.");
  process.exit(1);
}

const SPACING_MS = 140;
let nextSlot = 0;

export async function secFetch(url, attempt = 1) {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + SPACING_MS;
  await new Promise((resolve) => setTimeout(resolve, slot - now));

  let response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": `etf-research-script ${contact}` },
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    if (attempt >= 4) throw error;
    return secFetch(url, attempt + 1);
  }
  if (response.status === 403 || response.status === 429) {
    console.error(`The SEC refused a request (${response.status}). Stopping; try again later.`);
    process.exit(2);
  }
  if (response.status >= 500 && attempt < 4) {
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    return secFetch(url, attempt + 1);
  }
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response;
}

export async function inParallel(items, size, work) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
    })
  );
}
