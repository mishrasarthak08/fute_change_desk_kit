import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

const DEMO_ACCOUNTS = [
  "alpha.designer@alpha.test",
  "alpha.reviewer@alpha.test",
  "alpha.marketing@alpha.test",
  "alpha.sales@alpha.test",
  "beta.designer@beta.test",
  "beta.reviewer@beta.test",
];

/**
 * A building elevation that draws itself once (about 2.5 s): site line, outline, floors, then
 * the facade grid. Every path has pathLength=1, so the .draw class in globals.css can animate
 * the dash offset from 1 to 0. With reduced motion it simply appears. Decoration only.
 */
function ElevationDrawing() {
  const lines: { d: string; delay: number; opacity: number }[] = [
    { d: "M40 600h560", delay: 0, opacity: 0.55 }, // site line
    { d: "M250 600V150h238v450", delay: 0.25, opacity: 0.6 }, // tower
    { d: "M236 150h266M282 150V126h174v24M300 126V100h138v26", delay: 0.6, opacity: 0.5 }, // crown
    { d: "M150 600V460h100M488 460h80v140", delay: 0.75, opacity: 0.5 }, // podium
    ...Array.from({ length: 13 }, (_, i) => ({ d: `M250 ${182 + i * 32}h238`, delay: 0.9 + i * 0.06, opacity: 0.28 })), // floors
    ...Array.from({ length: 6 }, (_, i) => ({ d: `M${284 + i * 34} 150v450`, delay: 1.5 + i * 0.07, opacity: 0.16 })), // mullions
    ...[492, 524, 556].map((y, i) => ({ d: `M150 ${y}h100M488 ${y}h80`, delay: 1.7 + i * 0.08, opacity: 0.25 })), // podium floors
    { d: "M530 150v450M522 150h16M522 600h16", delay: 1.9, opacity: 0.35 }, // dimension
    { d: "M90 600v-40a16 16 0 0 1 32 0v40M380 600v-34", delay: 2.1, opacity: 0.3 }, // tree and entrance canopy post
  ];
  return (
    <svg aria-hidden viewBox="0 0 640 720" className="absolute inset-0 h-full w-full text-night-muted" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <pattern id="site-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" stroke="currentColor" strokeOpacity="0.06" />
        </pattern>
      </defs>
      <rect width="640" height="720" fill="url(#site-grid)" />
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="square">
        {lines.map((line, i) => (
          <path
            key={i}
            d={line.d}
            pathLength={1}
            strokeOpacity={line.opacity}
            className="draw"
            style={{ "--len": 1, "--draw-delay": `${line.delay}s`, "--draw-duration": "0.9s" } as React.CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}

export default async function LoginPage() {
  if (await currentUser()) redirect("/overview");
  const showDemoHint = process.env.NODE_ENV !== "production";

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <section className="relative hidden overflow-hidden bg-night text-[#f7f5f0] lg:flex lg:flex-col lg:justify-between lg:p-14">
        <ElevationDrawing />
        {/* Fades the drawing out behind the wordmark so the text stays easy to read. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-night via-night/90 to-transparent" />
        <p className="relative font-mono text-[11px] tracking-[0.18em] text-night-muted uppercase">Drawing 01 · Front elevation</p>
        <div className="relative max-w-lg">
          <p className="font-display text-[56px] leading-[1] tracking-[-0.02em]">Project Change Desk</p>
          <p className="mt-5 text-xl text-[#e9e4da]">Every design change, reviewed and communicated.</p>
          <p className="mt-3 max-w-md text-night-muted">
            Upload each version of a project brief. AI lists what changed, with quotes as proof. A reviewer decides,
            and marketing and sales hear about it the same day.
          </p>
        </div>
      </section>

      <section className="flex flex-col">
        <div className="bg-night px-5 py-6 text-[#f7f5f0] sm:px-10 lg:hidden">
          <p className="font-display text-3xl">Project Change Desk</p>
          <p className="mt-1 text-sm text-night-muted">Every design change, reviewed and communicated.</p>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10">
          <div className="w-full max-w-sm">
            <p className="font-mono text-[11px] tracking-[0.18em] text-muted uppercase">Sign in</p>
            <h1 className="mt-2 font-display text-[40px] leading-none tracking-[-0.02em]">Log in</h1>
            <p className="mt-3 text-muted">Use your work account.</p>
            <LoginForm />
            {showDemoHint && (
              <div className="mt-10 border-t border-dashed border-line pt-5 text-sm text-muted">
                <p className="font-medium text-ink">Demo accounts (local only)</p>
                <ul className="mt-2 space-y-0.5 font-mono text-xs">
                  {DEMO_ACCOUNTS.map((email) => (
                    <li key={email}>{email}</li>
                  ))}
                </ul>
                <p className="mt-2">Password: SEED_PASSWORD from .env.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
