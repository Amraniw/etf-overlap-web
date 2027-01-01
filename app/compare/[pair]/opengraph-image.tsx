import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { loadPair } from "./load";

export const alt = "How much two ETFs overlap, shown as a percentage";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RADIUS = 165;
const CENTER = { x: 870, y: 315 };

// The site's two discs, moved together by the overlap that was measured.
export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const [loaded, onest] = await Promise.all([
    loadPair((await params).pair),
    readFile(path.join(process.cwd(), "assets/Onest-Medium.ttf")),
  ]);
  const result = loaded.kind === "result" ? loaded.result : null;
  const overlap = result ? Math.min(100, result.weightedOverlap) : 55;
  const apart = 18 + (1 - overlap / 100) * 112;

  const disc = (x: number, color: string, glow: string) => ({
    position: "absolute" as const,
    left: x - RADIUS,
    top: CENTER.y - RADIUS,
    width: RADIUS * 2,
    height: RADIUS * 2,
    borderRadius: RADIUS,
    border: `4px solid ${color}`,
    boxShadow: `0 0 90px 10px ${glow}`,
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#070d22",
          color: "white",
          fontFamily: "Onest",
        }}
      >
        <div style={disc(CENTER.x - apart, "#5b82ff", "rgba(40,90,240,0.45)")} />
        <div style={disc(CENTER.x + apart, "#b58bb0", "rgba(150,90,150,0.4)")} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 72px",
            width: 640,
            height: "100%",
          }}
        >
          <div style={{ display: "flex", fontSize: 48, letterSpacing: "-0.03em" }}>
            {result ? `${result.tickerA} and ${result.tickerB}` : "ETF overlap"}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: result ? 176 : 76,
                lineHeight: 1,
                letterSpacing: "-0.04em",
              }}
            >
              {result ? `${overlap.toFixed(1)}%` : "See how much two funds share."}
            </div>
            {result && (
              <div style={{ display: "flex", marginTop: 16, fontSize: 44, color: "#d3dcf2" }}>
                overlap
              </div>
            )}
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#d3dcf2" }}>ETF Overlap Analyzer</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Onest", data: onest, weight: 500, style: "normal" }],
      // Drawing takes a moment and the answer only changes when the site is
      // published, which also clears this cache.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=31536000" },
    }
  );
}
