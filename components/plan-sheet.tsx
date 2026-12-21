// A small plan drawing for the 404 and error pages: a floor plan with one room drawn dashed
// (the page that "is not on the plans"). Draws itself once; with reduced motion it just appears.
const LINES = [
  { d: "M20 20h220v140H20z", delay: 0 },
  { d: "M20 80h90M110 20v140M110 110h130", delay: 0.3 },
  { d: "M60 80v-8M150 110v-8M110 135h-8", delay: 0.6 },
];

export function PlanSheet({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 260 180" className={`text-faint ${className}`} fill="none" stroke="currentColor" strokeWidth="1.25">
      {LINES.map((line) => (
        <path
          key={line.d}
          d={line.d}
          pathLength={1}
          className="draw"
          style={{ "--len": 1, "--draw-delay": `${line.delay}s`, "--draw-duration": "0.9s" } as React.CSSProperties}
        />
      ))}
      {/* the missing room */}
      <rect x="132" y="38" width="88" height="54" stroke="var(--brand)" strokeDasharray="4 4" opacity="0.8" />
      <path d="M168 58l16 16M184 58l-16 16" stroke="var(--brand)" opacity="0.8" />
    </svg>
  );
}
