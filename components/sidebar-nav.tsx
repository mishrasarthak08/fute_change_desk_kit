"use client";

// Sidebar links. The server layout decides WHICH links a role gets; this only highlights
// the current page.
import { Bell, FolderKanban, ListChecks, Newspaper } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = { projects: FolderKanban, review: ListChecks, feed: Newspaper, alerts: Bell };

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; count?: number };

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
              active ? "bg-[var(--brand)] text-white" : "text-muted hover:bg-sunken hover:text-ink"
            }`}
          >
            <Icon aria-hidden className="size-4" />
            <span className="flex-1">{item.label}</span>
            {item.count !== undefined && item.count > 0 && (
              <span
                aria-label={`${item.count} alerts`}
                className={`tabular rounded-full px-2 py-0.5 text-xs font-semibold ${active ? "bg-white/20 text-white" : "bg-[var(--brand)] text-white"}`}
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
