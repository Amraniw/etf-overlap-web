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
            left: 0,
            top: 6,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "#3b5bdb",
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
            background: "#a8788f",
            opacity: 0.85,
          }}
        />
      </div>
    ),
    { ...size }
  );
}
