// Layout for every logged-in page: checks the session and shows the org-branded header.
// The (app) folder name is a route group: it does not appear in the URL.
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { countAlerts } from "@/lib/changes";
import { can } from "@/lib/permissions";
import { LogoutButton } from "@/components/logout-button";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const { branding } = user.org.settings;
  const alertCount = await countAlerts(user);

  return (
    <>
      {/* The org colour comes from config/organizations.json via a CSS variable. */}
      <header
        style={{ "--org-color": branding.primaryColor } as React.CSSProperties}
        className="border-b-4 border-[var(--org-color)] bg-white"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="rounded bg-[var(--org-color)] px-2 py-1 text-sm font-bold text-white">
            {branding.logoText}
          </span>
          <span className="font-semibold text-[var(--org-color)]">{user.org.name}</span>
          <nav className="flex gap-4 text-sm">
            <Link href="/projects" className="underline">Projects</Link>
            {can(user, "viewPendingChanges") && <Link href="/review" className="underline">Review</Link>}
            <Link href="/feed" className="underline">Feed</Link>
            <Link href="/alerts" className="underline">
              Alerts <span className="rounded bg-[var(--org-color)] px-1.5 text-xs text-white">{alertCount}</span>
            </Link>
          </nav>
          <span className="ml-auto text-sm">
            {user.name} · {user.role}
          </span>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
