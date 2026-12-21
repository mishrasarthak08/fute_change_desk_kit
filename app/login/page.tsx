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

/** A quiet architectural elevation: floor lines, a facade grid and a site line. Decoration only. */
function ElevationDrawing() {
  const floors = Array.from({ length: 14 }, (_, i) => 120 + i * 32);
  const mullions = Array.from({ length: 7 }, (_, i) => 250 + i * 34);
  return (
    <svg aria-hidden viewBox="0 0 640 720" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax slice" fill="none">
      <defs>
        <pattern id="site-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" stroke="currentColor" strokeOpacity="0.05" />
        </pattern>
      </defs>
      <rect width="640" height="720" fill="url(#site-grid)" />
      <g stroke="currentColor" strokeOpacity="0.2" strokeWidth="1">
        {/* main tower */}
        <path d="M250 568V120h238v448" />
        {floors.map((y) => (
          <path key={y} d={`M250 ${y}h238`} strokeOpacity="0.12" />
        ))}
        {mullions.map((x) => (
          <path key={x} d={`M${x} 120v448`} strokeOpacity="0.08" />
        ))}
        {/* crown and podium */}
        <path d="M236 120h266M282 96h174v24M300 96V72h138v24" />
        <path d="M170 568V440h80M488 440h70v128" />
        <path d="M170 472h80M488 472h70M170 504h80M488 504h70M170 536h80M488 536h70" strokeOpacity="0.12" />
        {/* site line and dimension marks */}
        <path d="M60 568h520" strokeOpacity="0.35" />
        <path d="M520 120v448M514 120h12M514 568h12" strokeOpacity="0.18" strokeDasharray="3 5" />
        <circle cx="369" cy="620" r="3" fill="currentColor" fillOpacity="0.25" stroke="none" />
      </g>
    </svg>
  );
}

export default async function LoginPage() {
  if (await currentUser()) redirect("/projects");
  const showDemoHint = process.env.NODE_ENV !== "production";

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section className="relative hidden overflow-hidden bg-[#23221f] text-[#f7f5f0] lg:flex lg:flex-col lg:justify-between lg:p-14">
        <ElevationDrawing />
        {/* Fades the drawing out behind the headline so the text stays easy to read. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#23221f] via-[#23221f]/90 to-transparent" />
        <p className="relative font-display text-lg">Project Change Desk</p>
        <div className="relative max-w-md">
          <h1 className="font-display text-5xl leading-[1.05] font-normal tracking-tight text-balance">
            Every design change, reviewed and communicated.
          </h1>
          <p className="mt-5 text-[#d9d4ca]">
            Upload each version of a project brief. AI lists what changed, with quotes as proof. A reviewer decides,
            and marketing and sales hear about it the same day.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden">
            <p className="font-display text-2xl">Project Change Desk</p>
            <p className="mt-1 text-muted">Every design change, reviewed and communicated.</p>
          </div>
          <div className="mt-8 rounded-xl border border-line bg-surface p-7 shadow-card lg:mt-0">
            <h2 className="font-display text-2xl font-medium">Log in</h2>
            <p className="mt-1 text-sm text-muted">Use your work account.</p>
            <LoginForm />
          </div>
          {showDemoHint && (
            <div className="mt-6 rounded-xl border border-dashed border-line p-4 text-sm text-muted">
              <p className="font-medium text-ink">Demo accounts (local only)</p>
              <ul className="mt-2 space-y-0.5">
                {DEMO_ACCOUNTS.map((email) => (
                  <li key={email}>{email}</li>
                ))}
              </ul>
              <p className="mt-2">Password: SEED_PASSWORD from .env.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
