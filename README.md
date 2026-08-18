# ETF Overlap Analyzer

A full-stack web application that compares two ETFs and shows how much they actually overlap.

**Live demo:** https://etf-overlap-web.vercel.app

## Features

- Weighted ETF overlap score
- Top shared holdings
- Sector allocation comparison
- Diversification insights
- Real ETF data from Alpha Vantage
- 24-hour server-side caching
- Responsive premium fintech interface

## Tech Stack

- Next.js
- TypeScript
- React
- Tailwind CSS
- Framer Motion
- Alpha Vantage API
- Vercel

## How It Works

Enter two ETF tickers, such as `VOO` and `QQQ`.

The app fetches their holdings and sector data, calculates the weighted overlap between the two funds, and returns a visual comparison with diversification insights.

## Background

The original ETF analysis engine was built as a Python CLI. I then productized it into a full-stack Next.js application using Claude Code as an AI development tool for parts of the implementation, while I directed the architecture, tested the system, handled API integration, caching, deployment, and product decisions.

Market data is provided by Alpha Vantage.