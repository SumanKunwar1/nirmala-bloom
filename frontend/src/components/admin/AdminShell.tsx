import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Home,
  FileText,
  Info,
  Newspaper,
  Images,
  Library,
  Building2,
  HeartHandshake,
  HandCoins,
  Contact,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Target,
  Mails,
  Inbox,
  HelpCircle,
  WifiOff,
} from "lucide-react";
import nirmalaLogo from "@/assets/nirmala-logo.png";
import { useAuth, useHomeContent } from "@/lib/admin/context";
import { useUnreadCount } from "@/lib/admin/inbox";

type NavItem = { label: string; to: string; icon: typeof Home; badge?: "unread" };
type NavGroup = { title: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", to: "/admin", icon: LayoutDashboard },
      { label: "Messages", to: "/admin/messages", icon: Inbox, badge: "unread" },
    ],
  },
  {
    title: "Website pages",
    items: [
      { label: "Home page", to: "/admin/home", icon: Home },
      { label: "About", to: "/admin/about", icon: Info },
      { label: "Programs", to: "/admin/programs", icon: FileText },
      { label: "News & stories", to: "/admin/stories", icon: Newspaper },
      { label: "Gallery", to: "/admin/gallery", icon: Images },
      { label: "Resources", to: "/admin/resources", icon: Library },
      { label: "Partners", to: "/admin/partners", icon: Building2 },
      { label: "Get involved", to: "/admin/get-involved", icon: HeartHandshake },
      { label: "Contact details", to: "/admin/contact", icon: Contact },
    ],
  },
  {
    title: "Fundraising",
    items: [
      { label: "Campaigns", to: "/admin/campaigns", icon: Target },
      { label: "Donations", to: "/admin/donations", icon: HandCoins },
      { label: "Newsletter", to: "/admin/newsletter", icon: Mails },
    ],
  },
  {
    title: "Account",
    items: [{ label: "Settings", to: "/admin/settings", icon: Settings }],
  },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
  help,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  /** Plain-language tip shown under the header ("What is this page for?"). */
  help?: ReactNode;
}) {
  const { isAuthed, ready, user, logout } = useAuth();
  const { loading, loadError, refresh } = useHomeContent();
  const [retrying, setRetrying] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const unread = useUnreadCount();

  // Auth guard — bounce to sign-in, remembering where the user was going.
  useEffect(() => {
    // The shell can re-render once more while the login page loads; don't
    // overwrite the remembered page with the login page itself.
    if (ready && !isAuthed && !pathname.startsWith("/admin/login")) {
      navigate({ to: "/admin/login", search: { redirect: pathname } as never });
    }
  }, [ready, isAuthed, navigate, pathname]);

  // Close the mobile drawer on route change.
  useEffect(() => setMobileOpen(false), [pathname]);

  // Browser tab title shows the page and any unread messages.
  useEffect(() => {
    document.title = `${unread ? `(${unread}) ` : ""}${title} · Nirmala Admin`;
  }, [title, unread]);

  if (!ready || !isAuthed) {
    return (
      <div className="grid min-h-screen place-items-center bg-muted/40">
        <div className="flex items-center gap-3 text-text/60">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
          Loading admin…
        </div>
      </div>
    );
  }

  const isActive = (to: string) =>
    to === "/admin" ? pathname === "/admin" || pathname === "/admin/" : pathname.startsWith(to);

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/admin" className="flex items-center gap-2.5 px-5 py-5">
        <img src={nirmalaLogo} alt="" className="h-9 w-9 rounded-lg object-contain" />
        <div className="leading-tight">
          <div className="font-display text-sm font-bold text-ink">Nirmala Foundation</div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
            Admin panel
          </div>
        </div>
      </Link>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-3 scrollbar-thin">
        {NAV.map((group) => (
          <div key={group.title} className="mb-4">
            <div className="px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-text/40">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.to);
                const Icon = item.icon;
                const count = item.badge === "unread" ? unread : 0;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-primary text-white shadow-sm"
                        : "text-text/70 hover:bg-primary-pale hover:text-primary"
                    }`}
                  >
                    <Icon style={{ width: 18, height: 18 }} />
                    <span className="flex-1">{item.label}</span>
                    {count > 0 && (
                      <span
                        data-testid="unread-badge"
                        aria-label={`${count} unread`}
                        className={`min-w-[1.4rem] rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold ${
                          active ? "bg-white text-primary" : "bg-accent text-white"
                        }`}
                      >
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-white">
            {user?.name?.[0]?.toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-semibold text-ink">{user?.name}</div>
            <div className="truncate text-xs capitalize text-text/55">{user?.role ?? "admin"}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate({ to: "/admin/login" });
            }}
            aria-label="Sign out"
            title="Sign out"
            className="grid h-8 w-8 place-items-center rounded-lg text-text/50 transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-card lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[60] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-border bg-card shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-lg text-text/60 hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5 md:px-8 md:py-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="relative grid h-10 w-10 place-items-center rounded-lg text-text/70 hover:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-card" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-xl font-bold text-ink md:text-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-sm text-text/60 sm:block">{subtitle}</p>
              )}
            </div>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-semibold text-text/70 transition-colors hover:bg-muted hover:text-ink md:inline-flex"
            >
              <ExternalLink style={{ width: 15, height: 15 }} /> View site
            </a>
            {actions && (
              <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
                {actions}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-5 md:px-8 md:py-8">
          {help && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/15 bg-primary-pale/40 px-4 py-3 text-sm text-text/75">
              <HelpCircle
                className="mt-0.5 shrink-0 text-primary"
                style={{ width: 17, height: 17 }}
              />
              <div>{help}</div>
            </div>
          )}
          {loading ? (
            <div className="grid place-items-center py-24 text-sm text-text/60" role="status">
              <span className="mb-3 h-6 w-6 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
              Loading your content…
            </div>
          ) : loadError ? (
            // Never let anyone edit the built-in sample content by mistake.
            <div
              role="alert"
              className="mx-auto max-w-md rounded-2xl border border-destructive/25 bg-card p-8 text-center soft-shadow"
            >
              <WifiOff className="mx-auto h-10 w-10 text-destructive/70" />
              <h2 className="mt-4 font-display text-lg font-semibold text-ink">
                Can't reach the server
              </h2>
              <p className="mt-2 text-sm text-text/65">
                Your content couldn't be loaded, so editing is paused to keep your website safe.
                Check your internet connection and try again.
              </p>
              <button
                type="button"
                disabled={retrying}
                onClick={async () => {
                  setRetrying(true);
                  await refresh().catch(() => false);
                  setRetrying(false);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {retrying ? "Trying…" : "Try again"}
              </button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
