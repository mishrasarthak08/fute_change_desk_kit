"use client";

// The app's navigation: a fixed ink sidebar on desktop, a top bar with a slide-in drawer on
// small screens. The server layout decides WHICH links a role gets; this only shows them,
// highlights the current page and slides the brand-colour marker to it.
import { Bell, FolderKanban, LayoutDashboard, ListChecks, Menu, Newspaper, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { RoleChip } from "@/components/ui";

const ICONS = { overview: LayoutDashboard, projects: FolderKanban, review: ListChecks, feed: Newspaper, alerts: Bell };

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

type Props = {
  items: NavItem[];
  unreadAlerts: number;
  org: { name: string; logoText: string };
  user: { name: string; role: string };
};

/** The alerts page fires this event after marking alerts as seen, so the badge clears at once. */
export const ALERTS_SEEN_EVENT = "cd:alerts-seen";

function NavLinks({ items, unread, markerId, onNavigate }: { items: NavItem[]; unread: number; markerId: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <li key={item.href} className="relative">
            {active && (
              <motion.span
                layoutId={markerId}
                aria-hidden
                className="absolute inset-0 rounded-lg bg-[var(--brand)]"
                transition={{ type: "tween", duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-200 ${
                active ? "font-medium text-white" : "text-night-muted hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon aria-hidden className="size-4" strokeWidth={1.75} />
              <span className="flex-1">{item.label}</span>
              {item.icon === "alerts" && unread > 0 && (
                <span className="rounded-full bg-[#f7f5f0] px-2 py-0.5 font-mono text-[11px] font-medium text-night tabular">
                  {unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function BrandBlock({ org, compact = false }: { org: Props["org"]; compact?: boolean }) {
  return (
    <div className={`bg-[var(--brand)] text-white ${compact ? "rounded-md px-2.5 py-1" : "rounded-xl px-5 py-5"}`}>
      <p className={`font-display leading-none font-normal tracking-[0.06em] ${compact ? "text-lg" : "text-[32px]"}`}>{org.logoText}</p>
      {!compact && <p className="mt-2 text-sm text-white/85">{org.name}</p>}
    </div>
  );
}

function UserCard({ user }: { user: Props["user"] }) {
  return (
    <div className="flex items-end justify-between gap-3 border-t border-night-line pt-5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <div className="mt-1.5">
          <RoleChip role={user.role} onNight />
        </div>
      </div>
      <LogoutButton onNight />
    </div>
  );
}

export function SidebarNav({ items, unreadAlerts, org, user }: Props) {
  const [cleared, setCleared] = useState(false);
  const [lastCount, setLastCount] = useState(unreadAlerts);
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  // A new count from the server (after navigation) replaces a locally cleared badge.
  if (lastCount !== unreadAlerts) {
    setLastCount(unreadAlerts);
    setCleared(false);
  }
  const unread = cleared ? 0 : unreadAlerts;

  useEffect(() => {
    const clear = () => setCleared(true);
    window.addEventListener(ALERTS_SEEN_EVENT, clear);
    return () => window.removeEventListener(ALERTS_SEEN_EVENT, clear);
  }, []);
  // Close the drawer after navigating.
  useEffect(() => drawer.current?.close(), [pathname]);

  return (
    <>
      {/* Desktop: fixed ink sidebar */}
      <aside className="on-night fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-night px-4 py-6 lg:flex">
        <p className="px-1 font-display text-[15px] text-night-muted">Project Change Desk</p>
        <div className="mt-4">
          <BrandBlock org={org} />
        </div>
        <nav aria-label="Main" className="mt-8 flex-1">
          <NavLinks items={items} unread={unread} markerId="nav-marker" />
        </nav>
        <UserCard user={user} />
      </aside>

      {/* Small screens: top bar + drawer */}
      <header className="on-night sticky top-0 z-30 flex items-center justify-between gap-3 bg-night px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <BrandBlock org={org} compact />
          <span className="font-display text-[15px] text-white">Project Change Desk</span>
        </div>
        <button
          onClick={() => drawer.current?.showModal()}
          className="relative rounded-lg p-2 text-white hover:bg-white/10"
          aria-label={`Open menu${unread > 0 ? `, ${unread} unread alerts` : ""}`}
        >
          <Menu aria-hidden className="size-5" />
          {unread > 0 && <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#f7f5f0]" />}
        </button>
      </header>
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => e.target === drawer.current && drawer.current?.close()}
        className="on-night m-0 h-dvh max-h-none w-[min(20rem,88vw)] bg-night p-0 text-white [&[open]]:animate-[drawer-in-left_320ms_cubic-bezier(0.16,1,0.3,1)_both]"
      >
        <div className="flex h-full flex-col px-4 py-5">
          <div className="flex items-start justify-between gap-3">
            <BrandBlock org={org} />
            <button onClick={() => drawer.current?.close()} aria-label="Close menu" className="rounded-lg p-2 text-night-muted hover:bg-white/10 hover:text-white">
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <nav aria-label="Main" className="mt-8 flex-1">
            <NavLinks items={items} unread={unread} markerId="nav-marker-mobile" onNavigate={() => drawer.current?.close()} />
          </nav>
          <UserCard user={user} />
        </div>
      </dialog>
    </>
  );
}
