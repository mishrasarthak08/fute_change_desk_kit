"use client";

// The org's change pipeline on /overview: big serif numbers joined by a hairline that draws
// itself once. Numbers count up once; with reduced motion they appear at their final value.
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

export type Stage = { label: string; value: number; note: string };

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!node || reduce) return;
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (node.textContent = String(Math.round(v))),
    });
    return () => controls.stop();
  }, [value, reduce]);
  // The real number is rendered on the server, so it is correct without JavaScript too.
  return (
    <span ref={ref} className="tabular">
      {value}
    </span>
  );
}

export function Pipeline({ stages }: { stages: Stage[] }) {
  return (
    <ol className="relative grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-[repeat(var(--n),minmax(0,1fr))] sm:gap-x-0" style={{ "--n": stages.length } as React.CSSProperties}>
      {/* The connecting line, drawn from left to right once. */}
      <span aria-hidden className="absolute top-[7px] right-0 left-0 hidden h-px origin-left animate-[grow-x_1.1s_cubic-bezier(0.16,1,0.3,1)_both] bg-faint/70 sm:block" />
      {stages.map((stage, i) => (
        <li key={stage.label} className="relative sm:pr-6">
          <span
            aria-hidden
            className="relative block size-[15px] rounded-full border border-faint bg-canvas animate-[fade-up_300ms_cubic-bezier(0.16,1,0.3,1)_both]"
            style={{ animationDelay: `${150 + i * 120}ms` }}
          >
            <span className="absolute inset-[4px] rounded-full bg-[var(--brand)]" />
          </span>
          <p className="mt-4 font-display text-[44px] leading-none sm:mt-5 sm:text-[56px] font-light tracking-[-0.03em]">
            <CountUp value={stage.value} />
          </p>
          <p className="mt-3 font-mono text-[11px] font-medium tracking-[0.16em] text-ink uppercase">{stage.label}</p>
          <p className="mt-1 text-sm text-muted">{stage.note}</p>
        </li>
      ))}
    </ol>
  );
}
