import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  Boxes,
  Briefcase,
  CornerDownLeft,
  CreditCard,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MessagesSquare,
  Moon,
  Palette,
  Search,
  Settings as SettingsIcon,
  ShoppingBag,
  SquareKanban,
  SquarePen,
  Sun,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { employeesDirectory } from "../data/employees";
import { skins } from "../lib/skins";
import { useTheme } from "../lib/theme";
import { openComposer } from "../lib/mail-store";
import { createEmptyConversation } from "../lib/chat-store";
import { PersonAvatar } from "./person-avatar";

type Item = {
  id: string;
  label: string;
  hint?: string;
  group: "Navigate" | "Actions" | "People";
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string;
  run: () => void;
};

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate();
  const { toggle, setSkin, theme } = useTheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Remember what had focus before opening so Escape can hand it back.
  const openerRef = useRef<HTMLElement | null>(null);

  const close = () => {
    onOpenChange(false);
    setQuery("");
    setActive(0);
    openerRef.current?.focus?.();
  };

  const items = useMemo<Item[]>(() => {
    const nav: Item[] = [
      { id: "nav-dashboard", label: "Dashboard", group: "Navigate", icon: LayoutDashboard, run: () => navigate("/") },
      { id: "nav-orders", label: "Orders", group: "Navigate", icon: ShoppingBag, run: () => navigate("/orders") },
      { id: "nav-tracker", label: "Tracker", group: "Navigate", icon: SquareKanban, run: () => navigate("/tracker") },
      { id: "nav-mail", label: "Mail", group: "Navigate", icon: Mail, keywords: "email inbox messages", run: () => navigate("/mail/inbox") },
      { id: "nav-chat", label: "Chat", group: "Navigate", icon: MessagesSquare, keywords: "ai assistant threads chat", run: () => navigate("/chat") },
      { id: "nav-crm", label: "CRM", group: "Navigate", icon: Briefcase, keywords: "pipeline deals contacts accounts", run: () => navigate("/crm") },
      { id: "nav-finances", label: "Finances", group: "Navigate", icon: Wallet, keywords: "cashflow transactions expenses csv", run: () => navigate("/finances") },
      { id: "nav-billing", label: "Billing", group: "Navigate", icon: CreditCard, keywords: "plans pricing cart checkout invoices", run: () => navigate("/billing") },
      { id: "nav-auth", label: "Auth & Onboarding", group: "Navigate", icon: KeyRound, keywords: "login signin signup otp wizard", run: () => navigate("/auth") },
      { id: "nav-marketing", label: "Marketing", group: "Navigate", icon: LayoutTemplate, keywords: "landing hero pricing faq testimonials", run: () => navigate("/marketing") },
      { id: "nav-kit", label: "Component Kit", group: "Navigate", icon: Boxes, keywords: "components gallery buttons chips skins", run: () => navigate("/kit") },
      { id: "nav-analytics", label: "Analytics", group: "Navigate", icon: BarChart3, run: () => navigate("/analytics") },
      { id: "nav-directory", label: "Directory", group: "Navigate", icon: Users, keywords: "employees datagrid people", run: () => navigate("/employees") },
      { id: "nav-settings", label: "Settings", group: "Navigate", icon: SettingsIcon, run: () => navigate("/settings") },
      { id: "nav-help", label: "Help & Information", group: "Navigate", icon: HelpCircle, run: () => navigate("/help") },
    ];

    const actions: Item[] = [
      {
        id: "act-new-chat",
        label: "New chat",
        group: "Actions",
        icon: MessagesSquare,
        keywords: "ai assistant conversation start ask",
        run: () => {
          const id = createEmptyConversation();
          navigate(`/chat/${id}`);
        },
      },
      {
        id: "act-compose",
        label: "Compose email",
        group: "Actions",
        icon: SquarePen,
        keywords: "new mail message email write",
        run: () => {
          navigate("/mail/inbox");
          openComposer({ mode: "new" });
        },
      },
      {
        id: "act-theme",
        label: `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
        group: "Actions",
        icon: theme === "dark" ? Sun : Moon,
        keywords: "appearance theme dark light",
        run: toggle,
      },
      {
        id: "act-invite",
        label: "Invite a teammate",
        group: "Actions",
        icon: UserPlus,
        keywords: "member team add",
        run: () => navigate("/new"),
      },
      ...skins.map<Item>((s) => ({
        id: `skin-${s.id}`,
        label: `Skin: ${s.label}`,
        hint: s.blurb,
        group: "Actions",
        icon: Palette,
        keywords: `theme skin ${s.label}`,
        run: () => setSkin(s.id),
      })),
    ];

    const people: Item[] = employeesDirectory.map((e) => ({
      id: `person-${e.id}`,
      label: e.name,
      hint: `${e.role} · ${e.department}`,
      group: "People",
      icon: Users,
      keywords: `${e.email} ${e.role} ${e.department}`,
      run: () => navigate("/employees"),
    }));

    return [...nav, ...actions, ...people];
  }, [navigate, setSkin, theme, toggle]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.filter((i) => i.group !== "People").slice(0, 12);
    const matches = items.filter((i) =>
      `${i.label} ${i.hint ?? ""} ${i.keywords ?? ""}`.toLowerCase().includes(q),
    );
    return [
      ...matches.filter((i) => i.group !== "People").slice(0, 8),
      ...matches.filter((i) => i.group === "People").slice(0, 6),
    ];
  }, [items, query]);

  // clamp the cursor whenever the result set changes
  useEffect(() => setActive(0), [query, open]);

  useEffect(() => {
    if (open) {
      openerRef.current = (document.activeElement as HTMLElement) ?? null;
      const id = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => (results.length ? (i + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = results[active];
        if (item) {
          item.run();
          close();
        }
      } else if (e.key === "Tab") {
        // The only focusable control is the input; keep focus there.
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, results, active]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const groups: Item["group"][] = ["Navigate", "Actions", "People"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={close} />
      <div className="card-surface relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-overlay shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-border/70 px-4 py-3">
          <Search className="size-4 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, actions, people…"
            aria-label="Command input"
            role="combobox"
            aria-expanded
            aria-controls="command-palette-list"
            aria-autocomplete="list"
            aria-activedescendant={
              results[active] ? `command-option-${results[active].id}` : undefined
            }
            className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
          />
          <kbd className="rounded-md border border-border/70 px-1.5 py-0.5 text-xs text-muted">
            esc
          </kbd>
        </div>

        <div
          ref={listRef}
          id="command-palette-list"
          role="listbox"
          aria-label="Commands"
          className="max-h-[52vh] overflow-y-auto p-2"
        >
          {results.length === 0 && (
            <p role="presentation" className="px-3 py-8 text-center text-sm text-muted">
              No matches for “{query}”.
            </p>
          )}

          {groups.map((group) => {
            const groupItems = results.filter((r) => r.group === group);
            if (!groupItems.length) return null;
            return (
              <div key={group} className="mb-1.5">
                <p
                  id={`command-group-${group}`}
                  className="px-2 py-1 text-xs font-medium uppercase tracking-wider text-muted"
                >
                  {group}
                </p>
                {groupItems.map((item) => {
                  const index = results.indexOf(item);
                  const isActive = index === active;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`command-option-${item.id}`}
                      role="option"
                      aria-selected={isActive}
                      aria-labelledby={`command-group-${group} command-option-${item.id}`}
                      tabIndex={-1}
                      data-index={index}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => {
                        item.run();
                        close();
                      }}
                      className={[
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors",
                        isActive ? "bg-accent-soft text-accent-soft-foreground" : "text-foreground",
                      ].join(" ")}
                    >
                      {group === "People" && query ? (
                        <PersonAvatar
                          person={{
                            id: item.id,
                            initials: item.label
                              .split(" ")
                              .map((p) => p[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase(),
                            name: item.label,
                            email: "",
                            hue: "",
                          }}
                        />
                      ) : (
                        <Icon className={isActive ? "size-4 text-accent-text" : "size-4 text-muted"} />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        {item.hint && (
                          <span className="block truncate text-xs text-muted">{item.hint}</span>
                        )}
                      </span>
                      {isActive && <CornerDownLeft className="size-3.5 text-muted" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-border/70 px-4 py-2 text-xs text-muted">
          <span className="flex items-center gap-3">
            <span>↑↓ navigate</span>
            <span>↵ select</span>
          </span>
          <span className="tabular-nums">{results.length} results</span>
        </div>
      </div>
    </div>
  );
}
