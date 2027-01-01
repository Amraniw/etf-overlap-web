# ETF Overlap Analyzer

Compare two US stock ETFs and see how much of them is really the same, using the holdings each fund reports to the SEC.

**Live site:** https://etf-overlap-web.vercel.app

![VOO and VTI compared: an 89.2% overlap, with a plain-English explanation](docs/screenshot.jpg)

## Features

- A weighted overlap score, explained in two or three plain sentences
- Every shared holding, searchable, and the largest holdings only one fund has
- An interactive industry comparison with the companies behind each group
- Search by fund name or ticker
- A link, title and share image for every comparison, such as [/compare/voo-vti](https://etf-overlap-web.vercel.app/compare/voo-vti)
- The holdings date and the SEC report behind every result

It describes funds. It does not give financial advice.

## How the score works

For every stock both funds hold, take the **smaller** of its two weights, then add those up:

```
overlap = Σ min(weight in fund A, weight in fund B)
```

If a stock is 8% of one fund and 5% of the other, 5% counts, because that is the part you would own twice. A score of 60% means that 60% of each fund is matched by the other.

| Score | Label |
| --- | --- |
| Under 25% | Low |
| 25% to under 50% | Moderate |
| 50% and over | High |

- Holdings are matched by ISIN, the worldwide security ID, not by name or ticker. Two share classes of one company, such as GOOG and GOOGL, are different securities.
- Cash, derivatives and money market funds are left out. Negative (short) positions never count as shared.
- Incomplete data is never scaled up to look complete. The result says what is missing instead.

## Architecture

```mermaid
flowchart LR
  sec[SEC filings] -->|npm run data:refresh| data[(data/*.json)]
  data --> compare[lib/compare.ts]
  compare --> page["/compare/voo-vti<br/>page and share image"]
  compare --> api[POST /api/overlap]
  api --> form[Form in the browser]
```

Holdings are prepared ahead of time and shipped with the site. Visitors' requests never wait on an outside service, and there is no API key, quota or database.

| Path | What it does |
| --- | --- |
| `scripts/sec/` | Downloads the filings and turns them into compact files |
| `data/` | Those files: one per fund, plus securities and a fund index |
| `lib/` | Lookups, scoring, the takeaway and the notices. No interface code |
| `app/api/overlap` | Compares a pair. Limited to 30 requests a minute per visitor |
| `app/compare/[pair]` | A page and share image for each pair, rendered on the server |
| `components/overlap/` | The form, charts and tables |

Built with Next.js, React, TypeScript and Tailwind CSS, and hosted on Vercel. The charts and animation use no extra libraries.

## Data limitations

- **The holdings are a few months old.** Funds report every quarter and the SEC publishes the reports about two months later. Each result shows its dates and says when the two funds' dates differ.
- **Only US-listed stock ETFs with at least $100 million in assets**, about 1,420 of them. Bond, gold and crypto funds, funds that mostly hold other funds, and ETFs listed in Canada and elsewhere are not covered.
- **Leveraged, inverse and contract-heavy funds get no score.** They follow a market through swaps and futures, so their stocks don't show what they really hold. They are found from the contract sizes in their filings (over 20% of the fund), not from their names. The same goes for funds that bet against stocks (over 20%), borrow heavily, or have less than 80% of their value matched to specific stocks.
- **Covered-call funds are scored on the stocks they own**, with a note that they can perform differently.
- **Home-market shares and US receipts (ADRs) of one company count as different.** The effect is small for most broad funds and large for a few, such as EWZ and ILF. The site says why when someone asks for one.
- **Industry groups are our own**, based on SEC industry codes. They differ from the sectors on fund companies' sites. Many companies listed outside the US have no code. When more than 20% of either fund has none, the comparison is hidden.
- **The data is refreshed by hand**, so it only gets newer when someone runs the refresh below.
- The request limit is counted separately on each server, so it is a brake on abuse rather than an exact limit.

## Running it locally (for developers)

You don't need any of this to use the site. Just open the [live link](https://etf-overlap-web.vercel.app).

Needs Node.js 22 or newer. No keys or accounts.

```bash
git clone https://github.com/Amraniw/etf-overlap-web.git
cd etf-overlap-web
npm ci
npm run dev
```

Then open http://localhost:3000.

### Checks

```bash
npm run lint
npm run typecheck
npm test            # scoring, data and wording
npm run build
npm run test:e2e    # the built site in Chrome, on desktop and phone sizes
```

GitHub runs all of them on every pull request and every push to `main`. The end-to-end tests use the Chrome installed on your computer.

### Refreshing the data

1. Put a contact address in `.env.local` as `SEC_CONTACT_EMAIL`. The SEC requires one.
2. Delete `fixtures/raw/sec-funds` and `fixtures/raw/sec-lists`.
3. Run `npm run data:refresh`. It takes about an hour, because the SEC limits how fast requests can be made.
4. Run the checks, then commit `data/`.

## Background

The original ETF analysis engine was built as a Python CLI. I then productized it into a full-stack Next.js application using Claude Code as an AI development tool for parts of the implementation, while I directed the architecture, tested the system, handled API integration, caching, deployment, and product decisions.
