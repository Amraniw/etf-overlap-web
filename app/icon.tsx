import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

// Two overlapping circles - a literal mark for "overlap", echoing the
// wordmark in the header. Colors are hardcoded (not the CSS variables)
// since this renders outside the page's own stylesheet via Satori.
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 4,
            top: 6,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "#423bab",
            opacity: 0.85,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 12,
            top: 6,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "#9089f0",
            opacity: 0.85,
          }}
        />
      </div>
    ),
    { ...size }
  );
}
