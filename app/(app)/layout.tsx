// Layout for every logged-in page: checks the session and draws the org-branded shell.
// The (app) folder name is a route group: it does not appear in the URL.
import { requirePageUser } from "@/lib/auth";
import { listAlerts } from "@/lib/changes";
import { alertsSeenAt } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { SidebarNav, type NavItem } from "@/components/sidebar-nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const { branding } = user.org.settings;
  const [alerts, seenAt] = await Promise.all([listAlerts(user), alertsSeenAt(user.id)]);
  const unread = alerts.filter((a) => a.createdAt > seenAt).length;

  // Only links the role can use. The pages and the API check permissions again on the server.
  const nav: NavItem[] = [
    { href: "/overview", label: "Overview", icon: "overview" },
    { href: "/projects", label: "Projects", icon: "projects" },
    ...(can(user, "viewPendingChanges") ? [{ href: "/review", label: "Review desk", icon: "review" } as const] : []),
    { href: "/feed", label: "Feed", icon: "feed" },
    { href: "/alerts", label: "Alerts", icon: "alerts" },
  ];

  return (
    // The org colour comes from config/organizations.json and drives every accent via --brand.
    <div style={{ "--brand": branding.primaryColor } as React.CSSProperties} className="brand-scope min-h-screen">
      <SidebarNav
        items={nav}
        unreadAlerts={unread}
        org={{ name: user.org.name, logoText: branding.logoText }}
        user={{ name: user.name, role: user.role }}
      />
      <div className="lg:pl-64">
        <main className="reveal mx-auto w-full max-w-[1320px] px-5 pt-8 pb-16 sm:px-8 lg:px-12 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}
