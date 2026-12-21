// Small presentational building blocks shared by every page. No data access here.
import { LoaderCircle, type LucideIcon } from "lucide-react";

/** Button styles. "primary" is the org brand colour from the layout. */
export const button = {
  base: "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55",
  primary: "bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]",
  secondary: "border border-line bg-paper text-ink hover:border-faint hover:bg-surface",
  danger: "border border-red-700/70 bg-paper text-red-800 hover:bg-red-50",
  ghost: "text-muted hover:bg-sunken hover:text-ink",
};

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <LoaderCircle aria-hidden className={`${className} animate-spin`} />;
}

/** Small uppercase label set above a title ("PROJECT A", "REVIEW DESK"). */
export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-mono text-[11px] font-medium tracking-[0.18em] text-muted uppercase ${className}`}>{children}</p>;
}

/** Page header on a faint blueprint grid: eyebrow, large serif title, one-line description. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="blueprint -mx-5 mb-10 border-b border-line px-5 pt-2 pb-8 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
          <h1 className=" font-display text-[40px] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-[52px]">{title}</h1>
          <p className="mt-3 max-w-[60ch] text-muted">{description}</p>
        </div>
        {children}
      </div>
    </header>
  );
}

/** A hairline-bordered sheet. No heavy shadow: elevation is reserved for floating things. */
export function Panel({ className = "", children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-xl border border-line bg-paper ${className}`} {...rest}>
      {children}
    </div>
  );
}

/** Section label: small caps text followed by a hairline rule. */
export function SectionLabel({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <h2 className="shrink-0 font-mono text-[11px] font-medium tracking-[0.18em] text-muted uppercase">{children}</h2>
      <span aria-hidden className="h-px flex-1 bg-line" />
      {aside}
    </div>
  );
}

/** A blank drawing sheet with a few dashed construction lines, for empty states. */
function BlankSheet() {
  return (
    <svg aria-hidden viewBox="0 0 64 48" className="h-12 w-16 text-faint" fill="none" stroke="currentColor" strokeWidth="1">
      <rect x="6.5" y="4.5" width="51" height="39" rx="1.5" />
      <path d="M14 14h36M14 22h24M14 30h30" strokeDasharray="2 3" />
      <path d="M44 34l6-6M47 37l6-6" opacity="0.6" />
    </svg>
  );
}

export function EmptyState({ icon: Icon, children }: { icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-6 py-10 text-center text-muted">
      {Icon ? <Icon aria-hidden className="size-6 text-faint" strokeWidth={1.5} /> : <BlankSheet />}
      <p className="max-w-sm">{children}</p>
    </div>
  );
}

const DEPARTMENT_LABEL: Record<string, string> = { DESIGN: "Design", MARKETING: "Marketing", SALES: "Sales" };

export function DepartmentChip({ department }: { department: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs font-medium text-muted">
      {DEPARTMENT_LABEL[department] ?? department}
    </span>
  );
}

export function RoleChip({ role, onNight = false }: { role: string; onNight?: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.14em] uppercase ${
        onNight ? "border border-night-line text-night-muted" : "bg-[var(--brand-tint)] text-[var(--brand)]"
      }`}
    >
      {role.toLowerCase()}
    </span>
  );
}

/** Grey placeholder shapes shown while a page loads. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-soft-pulse rounded-lg bg-line/60 ${className}`} />;
}

/** Dates, version numbers and ids are set in the mono face. */
export function Mono({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`font-mono text-[0.92em] tabular ${className}`}>{children}</span>;
}

// Older names, kept until every page uses the new ones.
export const Card = Panel;
export const RoleBadge = RoleChip;
export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return <SectionLabel aside={aside}>{children}</SectionLabel>;
}
