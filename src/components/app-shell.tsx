import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Boxes,
  Briefcase,
  CreditCard,
  HelpCircle,
  KeyRound,
  Check,
  Copy,
  MailPlus,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Moon,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  Mail as MailIcon,
  Settings as SettingsIcon,
  ShoppingBag,
  SquareKanban,
  Sun,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button, Dropdown, Input, Separator } from "@heroui/react";
import { currentUser } from "../data/mock";
import { unreadInFolder, useMailState } from "../lib/mail-store";
import { CommandPalette } from "./command-palette";
import { Sheet } from "./sheet";
import { PersonAvatar } from "./person-avatar";
import { DawnformMark } from "./dawnform-mark";
import { SkinPicker } from "./skin-picker";
import { NotificationCenter } from "./notification-center";
import { ToastViewport } from "./toast-viewport";
import { useTheme } from "../lib/theme";
import { pushToast } from "../lib/toast-store";

type NavItem = { to: string; label: string; icon: LucideIcon; badge?: "mail" };

const primaryNav: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/orders", label: "Orders", icon: ShoppingBag },
  { to: "/tracker", label: "Tracker", icon: SquareKanban },
  { to: "/mail", label: "Mail", icon: MailIcon, badge: "mail" },
  { to: "/chat", label: "Chat", icon: MessagesSquare },
  { to: "/crm", label: "CRM", icon: Briefcase },
  { to: "/finances", label: "Finances", icon: Wallet },
  { to: "/billing", label: "Billing", icon: CreditCard },
  { to: "/new", label: "New", icon: Plus },
];

const insightNav: NavItem[] = [
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/employees", label: "Directory", icon: Users },
  { to: "/marketing", label: "Marketing", icon: LayoutTemplate },
  { to: "/kit", label: "Component Kit", icon: Boxes },
];

const accountNav: NavItem[] = [
  { to: "/auth", label: "Auth & Onboarding", icon: KeyRound },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
  { to: "/help", label: "Help & Information", icon: HelpCircle },
];

const titles: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Good morning, Nadia", subtitle: "Here’s what’s happening across your workspace." },
  "/orders": { title: "Orders", subtitle: "Manage and track customer orders." },
  "/tracker": { title: "Tracker", subtitle: "Track work across your team." },
  "/new": { title: "New", subtitle: "Create an order, task, or report." },
  "/analytics": { title: "Analytics", subtitle: "Explore how your product is performing." },
  "/employees": { title: "Directory", subtitle: "Every member, with bulk actions." },
  "/mail": { title: "Mail", subtitle: "Folders, threads, and compose." },
  "/chat": { title: "Chat", subtitle: "AI threads, library, and explore." },
  "/crm": { title: "CRM", subtitle: "Pipeline, deals, contacts, and accounts." },
  "/finances": { title: "Finances", subtitle: "Cashflow, expenses, and transactions." },
  "/billing": { title: "Billing", subtitle: "Plans, add-ons, cart, and invoices." },
  "/auth": { title: "Auth & Onboarding", subtitle: "Sign in, sign up, OTP, and workspace setup." },
  "/marketing": { title: "Marketing", subtitle: "Hero, bento grid, pricing, testimonials, and FAQ." },
  "/kit": { title: "Component Kit", subtitle: "Interactive Dawnform primitives across all skins." },
  "/settings": { title: "Settings", subtitle: "Manage your organization profile and preferences." },
  "/help": { title: "Help & Information", subtitle: "Find answers, contact support, or dig into the docs." },
};

/** <title> per route — deep links stay readable in tabs, history, and bookmarks. */
const documentTitles: Record<string, string> = {
  "/": "Dashboard",
  "/orders": "Orders",
  "/tracker": "Tracker",
  "/new": "New",
  "/mail": "Mail",
  "/chat": "Chat",
  "/crm": "CRM",
  "/finances": "Finances",
  "/billing": "Billing",
  "/auth": "Auth & Onboarding",
  "/marketing": "Marketing",
  "/kit": "Component Kit",
  "/analytics": "Analytics",
  "/employees": "Directory",
  "/settings": "Settings",
  "/help": "Help",
};

function titleFor(pathname: string) {
  const key = Object.keys(documentTitles)
    .filter((k) => (k === "/" ? pathname === "/" : pathname.startsWith(k)))
    .sort((a, b) => b.length - a.length)[0];
  return key ? documentTitles[key] : null;
}

function NavSection({
  label,
  items,
  onNavigate,
  mailUnread = 0,
  collapsed = false,
}: {
  label?: string;
  items: NavItem[];
  onNavigate?: () => void;
  mailUnread?: number;
  collapsed?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <p
          className={
            collapsed
              ? "sr-only"
              : "px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted"
          }
        >
          {label}
        </p>
      )}
      {items.map(({ to, label: itemLabel, icon: Icon, badge }) => {
        const showUnread = badge === "mail" && mailUnread > 0;
        return (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          onClick={onNavigate}
          title={collapsed ? itemLabel : undefined}
          className={({ isActive }) =>
            [
              "group flex items-center rounded-xl text-sm transition-colors",
              collapsed ? "justify-center px-2 py-2" : "gap-2.5 px-3 py-2",
              isActive
                ? "bg-surface-secondary font-medium text-foreground"
                : "text-muted hover:bg-surface-secondary/60 hover:text-foreground",
            ].join(" ")
          }
        >
          {({ isActive }) => (
            <>
              <span className="relative flex size-4 shrink-0 items-center justify-center">
                <Icon className={isActive ? "size-4 text-accent-text" : "size-4"} strokeWidth={1.9} />
                {collapsed && showUnread && (
                  <span
                    data-testid="mail-unread-badge"
                    className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-soft px-1 text-xs font-semibold leading-none tabular-nums text-accent-soft-foreground"
                  >
                    {mailUnread}
                  </span>
                )}
              </span>
              <span className={collapsed ? "sr-only" : "truncate"}>{itemLabel}</span>
              {!collapsed && showUnread && (
                <span
                  data-testid="mail-unread-badge"
                  className="ml-auto rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-semibold tabular-nums text-accent-soft-foreground"
                >
                  {mailUnread}
                </span>
              )}
            </>
          )}
        </NavLink>
        );
      })}
    </div>
  );
}

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className={collapsed ? "flex items-center justify-center px-0" : "flex items-center gap-2.5 px-1"}>
      <DawnformMark className="size-9 shrink-0" />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold tracking-tight">Dawnform</p>
          <p className="text-xs text-muted">Workspace</p>
        </div>
      )}
    </div>
  );
}

function signOutDemo() {
  // Demo app: there is no session server, so "logging out" clears the local demo
  // workspace state and returns you to the dashboard with a confirmation.
  pushToast({
    title: "Signed out of the demo",
    description: "This workspace stores no credentials — nothing was sent anywhere.",
    variant: "default",
  });
}

function SidebarBody({
  onNavigate,
  hideBrand,
  mailUnread = 0,
  onSignOut,
  collapsed = false,
}: {
  onNavigate?: () => void;
  hideBrand?: boolean;
  mailUnread?: number;
  onSignOut?: () => void;
  collapsed?: boolean;
}) {
  return (
    <div className={collapsed ? "flex h-full min-h-0 flex-col gap-6 p-2" : "flex h-full min-h-0 flex-col gap-6 p-4"}>
      {!hideBrand && <Brand collapsed={collapsed} />}
      <nav className="-mx-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-1">
        <NavSection items={primaryNav} onNavigate={onNavigate} mailUnread={mailUnread} collapsed={collapsed} />
        <NavSection label="Insights" items={insightNav} onNavigate={onNavigate} collapsed={collapsed} />
        <NavSection label="Account" items={accountNav} onNavigate={onNavigate} collapsed={collapsed} />
      </nav>
      <div className="mt-auto flex shrink-0 flex-col gap-3">
        <Separator />
        <button
          type="button"
          onClick={() => {
            onSignOut?.();
            onNavigate?.();
          }}
          title={collapsed ? "Log out" : undefined}
          aria-label={collapsed ? "Log out" : undefined}
          className={
            collapsed
              ? "flex items-center justify-center rounded-xl px-2 py-2 text-sm text-muted transition-colors hover:bg-surface-secondary/60 hover:text-foreground"
              : "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-secondary/60 hover:text-foreground"
          }
        >
          <LogOut className="size-4" strokeWidth={1.9} />
          <span className={collapsed ? "sr-only" : undefined}>Log out</span>
        </button>
      </div>
    </div>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SIDEBAR_COLLAPSED_KEY = "dawnform-sidebar-collapsed";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const { threads } = useMailState();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(() => {
    if (typeof localStorage === "undefined") return false;
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const toggleDesktopSidebar = () => {
    setDesktopCollapsed((v) => {
      const next = !v;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // ignore quota errors — the in-memory state is still correct for this session
      }
      return next;
    });
  };
  const mailUnread = unreadInFolder(threads, "inbox");
  const exact = titles[pathname];
  const prefixKey = exact
    ? undefined
    : Object.keys(titles).find((k) => k !== "/" && pathname.startsWith(k));
  const meta =
    exact ??
    (prefixKey
      ? titles[prefixKey]
      : { title: "Page not found", subtitle: "That address doesn’t match any page." });

  useEffect(() => setMobileOpen(false), [pathname]);

  // Keep the document title in step with the route (deep links, back/forward).
  useEffect(() => {
    const page = titleFor(pathname);
    document.title = page ? `${page} · Dawnform` : "Page not found · Dawnform";
  }, [pathname]);

  // ⌘K / Ctrl+K opens the command palette from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app-canvas flex min-h-screen text-foreground">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-foreground px-3 py-2 text-sm font-medium text-background focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      {/* desktop sidebar — collapsible between full width and an icons-only rail */}
      <aside
        id="app-sidebar"
        aria-label="Workspace navigation"
        className={`app-chrome sticky top-0 hidden h-screen shrink-0 overflow-hidden border-r border-border/70 bg-background transition-[width] duration-200 ease-in-out lg:block ${
          desktopCollapsed ? "w-20" : "w-64"
        }`}
      >
        <SidebarBody mailUnread={mailUnread} onSignOut={() => setSignOutOpen(true)} collapsed={desktopCollapsed} />
      </aside>

      {/* mobile drawer — same Sheet primitive as the order panel, so the
          dismiss gesture (backdrop, Escape, swipe toward the edge) is identical */}
      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        side="left"
        title="Navigation"
        header={
          <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
            <Brand />
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Close menu"
              onPress={() => setMobileOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
        }
      >
        <SidebarBody onNavigate={() => setMobileOpen(false)} hideBrand mailUnread={mailUnread} onSignOut={() => setSignOutOpen(true)} />
      </Sheet>

      {/* main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-chrome sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Open menu"
              className="lg:hidden"
              onPress={() => setMobileOpen(true)}
            >
              <Menu className="size-4" />
            </Button>
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={desktopCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!desktopCollapsed}
              aria-controls="app-sidebar"
              className="hidden lg:inline-flex"
              onPress={toggleDesktopSidebar}
            >
              {desktopCollapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </Button>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                {meta.title}
              </h1>
              <p className="hidden truncate text-xs text-muted sm:block">{meta.subtitle}</p>
            </div>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="hidden items-center gap-2 rounded-xl border border-border/70 bg-surface-secondary px-2.5 py-1.5 text-sm text-muted transition-colors hover:text-foreground md:flex"
            >
              <Search className="size-3.5" />
              <span className="pr-6">Search…</span>
              <kbd className="rounded border border-border/70 px-1 text-xs">⌘K</kbd>
            </button>
            <NotificationCenter />
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Open command palette"
              className="md:hidden"
              onPress={() => setCommandOpen(true)}
            >
              <Search className="size-4" />
            </Button>

            <div className="hidden sm:block">
              <SkinPicker />
            </div>

            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="hidden sm:inline-flex"
              onPress={toggle}
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            <Button
              variant="primary"
              size="sm"
              className="hidden sm:inline-flex"
              onPress={() => setInviteOpen(true)}
            >
              Invite
            </Button>

            <Dropdown>
              <Dropdown.Trigger aria-label="Account menu" className="rounded-full outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-accent">
                <PersonAvatar person={currentUser} />
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu
                  aria-label="Account"
                  onAction={(key) => {
                    const action = String(key);
                    if (action === "profile" || action === "settings") navigate("/settings");
                    if (action === "invite") setInviteOpen(true);
                    if (action === "theme") toggle();
                    if (action === "logout") setSignOutOpen(true);
                  }}
                >
                  <Dropdown.Item id="profile">Profile</Dropdown.Item>
                  <Dropdown.Item id="settings">Settings</Dropdown.Item>
                  <Dropdown.Item id="invite">Invite teammate</Dropdown.Item>
                  <Dropdown.Item id="theme" textValue="Toggle theme">
                    {theme === "dark" ? "Use light theme" : "Use dark theme"}
                  </Dropdown.Item>
                  <Dropdown.Item id="logout">Log out</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8"
        >
          {children}
        </main>
      </div>

      <Sheet
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open);
          if (!open) {
            setInviteEmail("");
            setInviteError(null);
            setInviteLink(null);
          }
        }}
        title="Invite a teammate"
        description="Generate a demo invite link to preview the flow. This will not send an email."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const email = inviteEmail.trim();
            if (!EMAIL_RE.test(email)) {
              setInviteError("Enter a valid email address, e.g. sam@dawnform.example.");
              return;
            }
            setInviteError(null);
            setInviteLink(`https://app.example.com/join?email=${encodeURIComponent(email)}&workspace=dawnform`);
            pushToast({
              title: "Demo invite link generated",
              description: `Preview link for ${email} — no email was sent.`,
              variant: "success",
            });
          }}
        >
          <label htmlFor="invite-email" className="text-sm font-medium">
            Email address
          </label>
          <Input
            id="invite-email"
            type="email"
            autoComplete="email"
            placeholder="teammate@company.com"
            value={inviteEmail}
            onChange={(e) => {
              setInviteEmail(e.target.value);
              if (inviteError) setInviteError(null);
            }}
            aria-invalid={inviteError ? true : undefined}
            aria-describedby={inviteError ? "invite-email-error" : undefined}
          />
          {inviteError ? (
            <p id="invite-email-error" role="alert" className="text-sm text-danger">
              {inviteError}
            </p>
          ) : null}
          {inviteLink ? (
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary/60 p-3">
              <p className="text-xs font-medium text-muted">Demo invite link</p>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate text-xs">{inviteLink}</code>
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    void navigator.clipboard?.writeText(inviteLink);
                    pushToast({ title: "Link copied", variant: "success" });
                  }}
                >
                  <Copy className="size-3.5" />
                  Copy
                </Button>
              </div>
            </div>
          ) : null}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onPress={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <MailPlus className="size-4" />
              Generate demo link
            </Button>
          </div>
        </form>
      </Sheet>

      <Sheet
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title="Log out?"
        description="You are viewing a local demo, so this only clears your confirmation — no session is destroyed."
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Signing out returns you to the dashboard. Your demo data stays as it is.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onPress={() => setSignOutOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onPress={() => {
                setSignOutOpen(false);
                signOutDemo();
                navigate("/");
              }}
            >
              <Check className="size-4" />
              Log out
            </Button>
          </div>
        </div>
      </Sheet>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <ToastViewport />
    </div>
  );
}
