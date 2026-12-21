// Layout for every logged-in page: checks the session and shows the org-branded sidebar.
// The (app) folder name is a route group: it does not appear in the URL.
import { requirePageUser } from "@/lib/auth";
import { countAlerts } from "@/lib/changes";
import { can } from "@/lib/permissions";
import { LogoutButton } from "@/components/logout-button";
import { SidebarNav, type NavItem } from "@/components/sidebar-nav";
import { RoleBadge } from "@/components/ui";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const { branding } = user.org.settings;
  const alertCount = await countAlerts(user);

  // Only links the role can use. The pages and API check permissions again on the server.
  const nav: NavItem[] = [
    { href: "/projects", label: "Projects", icon: "projects" },
    ...(can(user, "viewPendingChanges") ? [{ href: "/review", label: "Review", icon: "review" } as const] : []),
    { href: "/feed", label: "Feed", icon: "feed" },
    { href: "/alerts", label: "Alerts", icon: "alerts", count: alertCount },
  ];

  return (
    // The org colour comes from config/organizations.json and drives every accent via --brand.
    <div
      style={{ "--brand": branding.primaryColor } as React.CSSProperties}
      className="brand-scope min-h-screen lg:grid lg:grid-cols-[16rem_1fr]"
    >
      <aside className="border-b border-line bg-surface lg:border-r lg:border-b-0">
        <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 lg:block lg:px-6 lg:pt-7">
            <div>
              <p className="font-display text-lg leading-tight font-medium">Project Change Desk</p>
              <p className="mt-1 flex items-center gap-2 text-sm">
                <span className="rounded bg-[var(--brand)] px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-white">
                  {branding.logoText}
                </span>
                <span className="font-medium text-[var(--brand)]">{user.org.name}</span>
              </p>
            </div>
          </div>
          <div className="px-3 pb-3 lg:flex-1 lg:px-4 lg:pt-4">
            <SidebarNav items={nav} />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 lg:block lg:px-6 lg:py-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <div className="mt-1">
                <RoleBadge role={user.role} />
              </div>
            </div>
            <div className="lg:mt-3 lg:-ml-2">
              <LogoutButton />
            </div>
          </div>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 lg:px-12 lg:py-12">{children}</main>
    </div>
  );
}
