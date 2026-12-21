"use client";

// Last-resort error screen if even the root layout fails. Must render its own <html>,
// so it uses inline styles instead of the app's CSS.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#F7F5F0", color: "#1C1C1C", padding: "6rem 1.5rem", textAlign: "center" }}>
        <h1 style={{ fontWeight: 500 }}>Something went wrong</h1>
        <p style={{ color: "#5F5B54", fontFamily: "sans-serif" }}>Please try again.</p>
        <button onClick={reset} style={{ marginTop: "1rem", padding: "0.5rem 1rem", borderRadius: 8, border: "1px solid #E7E2D9", background: "#fff", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
