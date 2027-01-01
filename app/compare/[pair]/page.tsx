import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import SitePage from "@/components/SitePage";
import { pairPath, pairTitle } from "@/lib/pair";
import { loadPair } from "./load";

type Props = PageProps<"/compare/[pair]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const loaded = await loadPair((await params).pair);
  if (loaded.kind !== "result") {
    return { title: "Compare two ETFs", robots: { index: false } };
  }

  const { tickerA, tickerB, weightedOverlap, takeaway } = loaded.result;
  const title = pairTitle(tickerA, tickerB, weightedOverlap);
  const description = takeaway.slice(0, 2).join(" ");
  // VOO/VTI and VTI/VOO say the same thing, so search engines get one address.
  const [first, second] = [tickerA, tickerB].sort();
  return {
    title,
    description,
    alternates: { canonical: pairPath(first, second) },
    openGraph: { title, description, url: pairPath(tickerA, tickerB), type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ComparePage({ params }: Props) {
  const { pair } = await params;
  const loaded = await loadPair(pair);
  if (loaded.kind === "not-a-pair") notFound();
  if (loaded.kind === "problem") return <SitePage initialError={loaded.message} />;

  const path = pairPath(loaded.result.tickerA, loaded.result.tickerB);
  if (path !== `/compare/${pair}`) permanentRedirect(path);
  return <SitePage initialResult={loaded.result} />;
}
