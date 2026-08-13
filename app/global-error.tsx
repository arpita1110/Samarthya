"use client";

import { useEffect } from "react";

// global-error replaces the root layout when the layout itself throws, so it
// must define its own <html>/<body> and not depend on any app-level provider,
// Tailwind, or the design-system components. Uses inline styles only — a
// self-contained dark terminal card. Logs server-side, never shows raw
// internals.
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error?.message, error?.digest);
  }, [error]);

  const bodyStyle: React.CSSProperties = {
    margin: 0,
    minHeight: "100vh",
    background: "#0c0c0e",
    color: "#f4f4f5",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  };

  const cardStyle: React.CSSProperties = {
    position: "relative",
    maxWidth: 460,
    width: "100%",
    background: "rgba(9, 9, 11, 0.92)",
    border: "1px solid #27272a",
    boxShadow: "0 25px 60px -20px rgba(0,0,0,0.8)",
    padding: "36px 32px",
  };

  const corner: React.CSSProperties = {
    position: "absolute",
    width: 12,
    height: 12,
  };

  const metaRow: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 24,
    fontSize: 11,
    letterSpacing: "0.08em",
    color: "#71717a",
  };

  const metaBox: React.CSSProperties = {
    background: "rgba(24, 24, 27, 0.8)",
    border: "1px solid #27272a",
    padding: "10px 12px",
  };

  const btnPrimary: React.CSSProperties = {
    padding: "12px 22px",
    border: "1px solid #3f3f46",
    background: "#27272a",
    color: "#fafafa",
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
    fontFamily: "inherit",
  };

  const btnGhost: React.CSSProperties = {
    padding: "12px 22px",
    background: "transparent",
    color: "#d4d4d8",
    border: "1px solid #27272a",
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
    fontFamily: "inherit",
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body style={bodyStyle}>
        <div style={cardStyle}>
          {/* Sharp 90-degree corner brackets */}
          <span style={{ ...corner, top: 8, left: 8, borderTop: "2px solid rgba(255,255,255,0.3)", borderLeft: "2px solid rgba(255,255,255,0.3)" }} />
          <span style={{ ...corner, top: 8, right: 8, borderTop: "2px solid rgba(255,255,255,0.3)", borderRight: "2px solid rgba(255,255,255,0.3)" }} />
          <span style={{ ...corner, bottom: 8, left: 8, borderBottom: "2px solid rgba(255,255,255,0.3)", borderLeft: "2px solid rgba(255,255,255,0.3)" }} />
          <span style={{ ...corner, bottom: 8, right: 8, borderBottom: "2px solid rgba(255,255,255,0.3)", borderRight: "2px solid rgba(255,255,255,0.3)" }} />

          <div style={metaRow}>
            <span style={{ color: "#f87171" }}>CRITICAL SYSTEM EXCEPTION</span>
            <span>SAMARTHYA // ROOT</span>
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 700, margin: "0 0 8px", fontFamily: "system-ui, sans-serif" }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: "#a1a1aa", margin: "0 0 24px" }}>
            The application shell failed to initialize. Your data is safe — please retry recovery.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 24 }}>
            <div style={metaBox}>
              <div style={{ fontSize: 10, color: "#71717a", letterSpacing: "0.08em", marginBottom: 4 }}>ERROR DIGEST</div>
              <div style={{ fontSize: 12, color: "#e4e4e7" }}>{error?.digest ? error.digest.slice(0, 12) : "N/A"}</div>
            </div>
            <div style={metaBox}>
              <div style={{ fontSize: 10, color: "#71717a", letterSpacing: "0.08em", marginBottom: 4 }}>STATUS</div>
              <div style={{ fontSize: 12, color: "#e4e4e7" }}>RECOVERABLE</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={retry} style={btnPrimary}>Try Again</button>
            <button onClick={() => window.location.reload()} style={btnGhost}>Reload</button>
          </div>
        </div>
      </body>
    </html>
  );
}
