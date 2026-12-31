import { ImageResponse } from "next/og";

export const alt = "UniHub AI: find your people on campus";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when someone shares a link to the app. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#09090b",
          color: "#f5f5f7",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, color: "#2997ff" }}>UniHub AI</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 88, letterSpacing: -3 }}>Find your people on campus.</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 34, color: "#a1a1a6" }}>
            Contact details stay hidden until you both agree to share them.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
