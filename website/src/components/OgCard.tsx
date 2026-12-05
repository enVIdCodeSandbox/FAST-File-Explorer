import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "FAST File Explorer — Multi-threaded Rust File Manager";

export function renderOgCard() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#14171c",
          color: "#eef2f6",
          padding: "56px 64px",
          border: "8px solid #1c2028",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(255,255,255,0.12)",
            paddingBottom: "20px",
            fontSize: "20px",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#98a4b3",
          }}
        >
          <span>FAST FILE EXPLORER • RUST + TAURI 2 + REACT</span>
          <span style={{ color: "#4cc2ff", fontWeight: 700 }}>GPL-3.0-OR-LATER</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "20px",
              fontSize: "88px",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
            }}
          >
            <span style={{ color: "#4cc2ff" }}>FAST</span>
            <span>File Explorer</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "30px",
              color: "#98a4b3",
              maxWidth: "920px",
              lineHeight: 1.4,
            }}
          >
            Isolated I/O worker pools, 40-byte SIMD search index, adaptive Robocopy/rsync transfers,
            SFTP/WebDAV/MTP, and 40+ customizable themes.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "22px",
            fontSize: "20px",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#98a4b3",
          }}
        >
          <span>WINDOWS</span>
          <span>•</span>
          <span>MACOS</span>
          <span>•</span>
          <span>LINUX</span>
          <span>•</span>
          <span>ANDROID</span>
          <span>•</span>
          <span>IOS</span>
        </div>
      </div>
    ),
    { ...OG_SIZE }
  );
}
