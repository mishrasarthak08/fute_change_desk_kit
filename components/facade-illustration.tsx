// A small abstract building elevation drawn in brand-colour hairlines.
// Deterministic: the same project code always gives the same drawing. No images.
// On hover of a parent with the "group" class, the lines redraw themselves.

/** Tiny seeded random number generator (mulberry32), so drawings never change between renders. */
function seeded(text: string) {
  let seed = [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function FacadeIllustration({ code, className = "" }: { code: string; className?: string }) {
  const random = seeded(code);
  const pick = (min: number, max: number) => Math.round(min + random() * (max - min));

  const ground = 170;
  const floors = pick(7, 13);
  const floorHeight = 11;
  const bays = pick(4, 7);
  const width = bays * 18;
  const left = 160 - width / 2;
  const top = ground - floors * floorHeight;
  const podium = pick(0, 1) === 1;
  const crown = pick(0, 2);

  const lines: string[] = [];
  lines.push(`M${left} ${ground}V${top}H${left + width}V${ground}`); // outline
  for (let f = 1; f < floors; f++) lines.push(`M${left} ${top + f * floorHeight}H${left + width}`); // floor lines
  for (let b = 1; b < bays; b++) lines.push(`M${left + b * 18} ${top + floorHeight}V${ground - (podium ? 22 : 0)}`); // mullions
  if (crown === 1) lines.push(`M${left + 10} ${top}V${top - 14}H${left + width - 10}V${top}`);
  if (crown === 2) lines.push(`M${left - 6} ${top}H${left + width + 6}M${left + width / 2 - 14} ${top}V${top - 20}H${left + width / 2 + 14}V${top}`);
  if (podium) lines.push(`M${left - 34} ${ground}V${ground - 22}H${left}M${left + width} ${ground - 22}H${left + width + 34}V${ground}`);

  return (
    <svg aria-hidden viewBox="0 0 320 190" fill="none" className={className}>
      <path d="M24 170.5H296" stroke="var(--color-faint)" strokeWidth="1" />
      {lines.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          stroke="var(--brand)"
          strokeWidth="1"
          strokeOpacity={i === 0 ? 0.9 : 0.45}
          strokeDasharray="1"
          className="group-hover:animate-[redraw_700ms_cubic-bezier(0.16,1,0.3,1)_both]"
          style={{ animationDelay: `${Math.min(i * 25, 300)}ms` }}
        />
      ))}
    </svg>
  );
}
