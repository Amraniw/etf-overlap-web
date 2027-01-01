import type { MetadataRoute } from "next";
import { pairPath } from "@/lib/pair";
import { POPULAR_PAIRS } from "@/lib/popular-pairs";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL },
    ...POPULAR_PAIRS.map((pair) => ({ url: `${SITE_URL}${pairPath(...pair)}` })),
  ];
}
