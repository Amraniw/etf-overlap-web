import { NextRequest, NextResponse } from "next/server";
import { compareFunds } from "@/lib/compare";
import { FundError, type FundErrorKind } from "@/lib/fund-data";
import { secondsToWait } from "@/lib/rate-limit";

const ERROR_STATUS: Record<FundErrorKind, number> = {
  invalid_ticker: 400,
  unknown_ticker: 404,
  not_an_etf: 422,
  not_covered: 422,
  bad_data: 500,
};

const fail = (error: string, status: number, headers?: HeadersInit) =>
  NextResponse.json({ error }, { status, headers });

export async function POST(request: NextRequest) {
  // Vercel sets this header itself, so a visitor can't fake it there.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const wait = secondsToWait(visitor);
  if (wait > 0) {
    return fail("That's a lot of comparisons at once. Please wait a minute and try again.", 429, {
      "Retry-After": String(wait),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Request body must be valid JSON.", 400);
  }

  const { tickerA, tickerB } = (body ?? {}) as Record<string, unknown>;
  if (typeof tickerA !== "string" || typeof tickerB !== "string" || !tickerA || !tickerB) {
    return fail("Both tickerA and tickerB are required.", 400);
  }

  try {
    return NextResponse.json(await compareFunds(tickerA, tickerB));
  } catch (error) {
    if (error instanceof FundError) {
      if (error.kind === "bad_data") console.error("Damaged fund data:", error.ticker);
      return fail(error.message, ERROR_STATUS[error.kind]);
    }
    console.error("Overlap request failed:", error);
    return fail("Something went wrong on our side. Please try again in a minute.", 500);
  }
}
