# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyday investors who manage their own money. They hold two ETFs, or are about to buy a second one, and want to know whether the two are really the same thing. They may have no finance background.

## Product Purpose

ETF Overlap Analyzer compares two ETFs and shows how much of them is the same: a weighted overlap score, the top shared holdings, how their sectors differ, and a short plain-English read on what that means.

Success means real investors use it regularly: they come back to it and share it.

## Positioning

The score is weighted, not a count of names in common. For every stock both funds own, it takes the smaller of the two weights and adds them up, so the result is the share of each fund that is duplicated. It is calculated from real fund holdings.

## Operating Context

- A visitor types two tickers, or picks an example pair, and compares them. Results appear on the same page.
- The live site is https://etf-overlap-web.vercel.app, hosted on Vercel.
- The analysis began as a Python command-line tool and was then built into this Next.js app.

## Capabilities and Constraints

Confirmed functionality:

- Compares exactly two different tickers, each 1 to 6 letters.
- Overlap levels: low is under 25%, moderate is 25% up to 50%, high is 50% and over. High overlap also shows a diversification warning.
- Shows the ten largest shared holdings, and only the sectors reported for both funds.
- Results are not saved and do not have their own link.

Binding constraints:

- **Free data plan only.** Market data comes from Alpha Vantage's free tier, which limits how many requests can be made. Real requests are spaced at least 1.2 seconds apart, and each fund is cached for 24 hours. New features must fit within this.
- **No financial advice.** Explain the overlap as facts. Never tell people what to buy, sell or hold.
- **No sign-up.** Anyone can compare two ETFs straight away, without an account.
- **Beginner-friendly words.** Plain English throughout; explain any finance term that has to be used.

Known issue, seen 2026-12-31: Alpha Vantage returned no data for QQQ, on both the live site and a local copy. The example pairs no longer use it.

Undecided:

- How regular use by many people fits within the free data plan's request limit.

## Brand Commitments

- Product name: ETF Overlap Analyzer. The header wordmark is "Overlap".
- Market data is credited to Alpha Vantage.

## Evidence on Hand

- Real fund holdings and sector weights from Alpha Vantage, through `app/api/overlap/route.ts`.
- There are no testimonials, user numbers, press mentions or case studies. Do not invent any.

## Product Principles

1. **Answer first.** Someone should learn how much two funds overlap within moments of arriving.
2. **Plain over clever.** If a beginner would need to look a word up, explain it or replace it.
3. **Show the facts, leave the decision.** Describe what two funds share and let the investor decide what to do.
4. **Only real numbers.** When fund data is missing or unavailable, say so clearly; never fill the gap.
5. **Worth coming back to.** Favour what makes repeat checks quick, within the free data limit.
