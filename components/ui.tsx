// Small presentational building blocks shared by every page. No data access here.
import { LoaderCircle, type LucideIcon } from "lucide-react";

/** Button styles. "primary" uses the org brand colour from the layout. */
export const button = {
  base: "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
  primary: "bg-[var(--brand)] text-white hover:bg-[color-mix(in_oklab,var(--brand)_85%,black)]",
  secondary: "border border-line bg-surface text-ink hover:bg-sunken",
  danger: "border border-red-700 bg-surface text-red-800 hover:bg-red-50",
};

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <LoaderCircle aria-hidden className={`${className} animate-spin`} />;
}

/** Serif page title with a one-line description. */
export function PageHeader({ title, description, children }: { title: React.ReactNode; description: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight text-balance sm:text-4xl">{title}</h1>
        <p className="mt-2 text-muted">{description}</p>
      </div>
      {children}
    </header>
  );
}

export function Card({ className = "", children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-xl border border-line bg-surface shadow-card ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-display text-xl font-medium">{children}</h2>
      {aside}
    </div>
  );
}

export function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-6 py-10 text-center text-muted">
      <Icon aria-hidden className="size-6 text-faint" strokeWidth={1.5} />
      <p className="max-w-sm">{children}</p>
    </div>
  );
}

const DEPARTMENT_LABEL: Record<string, string> = { DESIGN: "Design", MARKETING: "Marketing", SALES: "Sales" };

export function DepartmentChip({ department }: { department: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-medium text-muted">
      {DEPARTMENT_LABEL[department] ?? department}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  return (
    <span className="inline-flex rounded-full bg-[var(--brand-tint)] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--brand)] uppercase">
      {role.toLowerCase()}
    </span>
  );
}

/** Grey block placeholders shown while a page loads. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-soft-pulse rounded-lg bg-line/70 ${className}`} />;
}
