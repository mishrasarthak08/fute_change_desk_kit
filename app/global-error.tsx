"use client";

// Last-resort error screen if even the root layout fails. It must render its own <html>, and the
// app's CSS and fonts may not have loaded, so it uses inline styles with the same colours.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f7f5f0", color: "#1c1c1c", fontFamily: "Georgia, 'Times New Roman', serif" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "8rem 1.5rem" }}>
          <p style={{ fontFamily: "ui-monospace, monospace", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "#5f5b54" }}>
            Something went wrong
          </p>
          <h1 style={{ fontSize: 40, fontWeight: 400, lineHeight: 1.05, margin: "0.75rem 0 0" }}>The app could not be loaded</h1>
          <p style={{ fontFamily: "system-ui, sans-serif", color: "#5f5b54", marginTop: "1rem" }}>Nothing was changed. Please try again.</p>
          <button
            onClick={reset}
            style={{ marginTop: "1.5rem", padding: "0.55rem 1rem", borderRadius: 8, border: "1px solid #e2dcd1", background: "#fcfbf8", font: "500 14px system-ui, sans-serif", cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
