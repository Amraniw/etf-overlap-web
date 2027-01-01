# ETF Overlap Analyzer

A full-stack web application that compares two ETFs and shows how much they actually overlap.

**Live demo:** https://etf-overlap-web.vercel.app

## Features

- Weighted ETF overlap score
- Top shared holdings
- Industry comparison
- Plain-English takeaway
- A link, title and share image for every comparison
- Search by fund name or ticker
- Official holdings from funds' SEC filings, with the holdings date on every result
- No API keys or outside services needed to run
- Responsive premium fintech interface

## Tech Stack

- Next.js
- TypeScript
- React
- Tailwind CSS
- Framer Motion
- SEC N-PORT filings
- Vercel

## How It Works

Enter two ETF tickers, such as `SPY` and `VUG`.

The app looks up their holdings, calculates the weighted overlap between the two funds, and returns a visual comparison with a plain-English takeaway.

## Background

The original ETF analysis engine was built as a Python CLI. I then productized it into a full-stack Next.js application using Claude Code as an AI development tool for parts of the implementation, while I directed the architecture, tested the system, handled API integration, caching, deployment, and product decisions.

## Data

Holdings come from the N-PORT reports that US funds file with the SEC. Funds report every quarter and the reports become public about two months later, so the figures are a few months old. Each result shows its holdings date.

- Covers US-listed stock ETFs with at least $100 million in assets. Bond, gold and crypto funds are not covered.
- Holdings are matched by ISIN, the worldwide security ID.
- Tickers and industry groups are worked out from SEC data. The groups are not the licensed sector names fund companies use.

The prepared data lives in `data/`. To refresh it, set `SEC_CONTACT_EMAIL` in `.env.local` (the SEC requires a contact address), delete `fixtures/raw/sec-funds` and `fixtures/raw/sec-lists`, and run `npm run data:refresh`. It takes about an hour because the SEC limits how fast requests can be made.
