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

This project began as a Python CLI ETF overlap analyzer and was later rebuilt as a full-stack Next.js application.

Market data is provided by Alpha Vantage.