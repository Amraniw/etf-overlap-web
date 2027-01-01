import { NextResponse, type NextRequest } from "next/server";
import { pairPath, parsePair } from "@/lib/pair";

// The form lands here only when Compare is pressed before the page's scripts
// have loaded: /compare?a=VOO&b=VTI goes on to /compare/voo-vti.
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const path = pairPath(searchParams.get("a")?.trim() ?? "", searchParams.get("b")?.trim() ?? "");
  const isPair = parsePair(path.slice("/compare/".length));
  return NextResponse.redirect(new URL(isPair ? path : "/#compare", request.url), 307);
}
