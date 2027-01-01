import { NextResponse } from "next/server";
import { listFunds } from "@/lib/fund-data";

// Written once when the site is built, so searching never waits on a lookup.
export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json(await listFunds());
}
