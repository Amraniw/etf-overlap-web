# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyday investors who manage their own money. They hold two ETFs, or are about to buy a second one, and want to know whether the two are really the same thing. They may have no finance background.

## Product Purpose

ETF Overlap Analyzer compares two ETFs and shows how much of them is the same: a weighted overlap score, the holdings they share, what only one of them holds, how their industries differ, and a short plain-English read on what that means.

Success means real investors use it regularly: they come back to it and share it.

## Positioning

The score is weighted, not a count of names in common. For every stock both funds own, it takes the smaller of the two weights and adds them up, so the result is the share of each fund that is duplicated. It is calculated from real fund holdings.

## Operating Context

- A visitor picks two funds by ticker or name, or an example pair, and compares them. Results appear on the same page, and each has its own link.
- The live site is https://etf-overlap-web.vercel.app, hosted on Vercel.
- The analysis began as a Python command-line tool and was then built into this Next.js app.

## Capabilities and Constraints

Confirmed functionality:

- Compares exactly two different US-listed ETFs.
- Overlap levels: low is under 25%, moderate is 25% up to 50%, high is 50% and over. Two or three sentences explain the result without advice.
- Shows ten shared holdings at first and all of them on request, the largest holdings only one fund has, and industry groups based on SEC industry codes.
- Every comparison has its own link, title and share image, such as `/compare/voo-vti`. Nothing about visitors is saved.

Binding constraints:

- **Free, public data only.** Holdings come from N-PORT reports funds file with the SEC, prepared ahead of time by `scripts/sec` and shipped in `data/`. They are a few months old, so every result shows its holdings date. Covers US stock ETFs with at least $100 million in assets. Funds whose stocks say little about what they follow (leveraged, inverse, contract-heavy, or under 80% matched) get a plain explanation instead of a score.
- **No financial advice.** Explain the overlap as facts. Never tell people what to buy, sell or hold.
- **No sign-up.** Anyone can compare two ETFs straight away, without an account.
- **Beginner-friendly words.** Plain English throughout; explain any finance term that has to be used.

Undecided:

- How the data gets refreshed each quarter: by hand with `npm run data:refresh`, or automatically.

## Brand Commitments

- Product name: ETF Overlap Analyzer. The header wordmark is "Overlap".
- Holdings are credited to the funds' SEC reports.

## Evidence on Hand

- Real fund holdings from SEC filings, through `app/api/overlap/route.ts`.
- There are no testimonials, user numbers, press mentions or case studies. Do not invent any.

## Product Principles

1. **Answer first.** Someone should learn how much two funds overlap within moments of arriving.
2. **Plain over clever.** If a beginner would need to look a word up, explain it or replace it.
3. **Show the facts, leave the decision.** Describe what two funds share and let the investor decide what to do.
4. **Only real numbers.** When fund data is missing or unavailable, say so clearly; never fill the gap.
5. **Worth coming back to.** Favour what makes repeat checks quick, within the limits of quarterly data.
