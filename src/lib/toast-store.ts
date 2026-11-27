import { useSyncExternalStore } from "react";

export type ToastVariant = "default" | "success" | "warning" | "danger";

export type ToastItem = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  /** Optional single action (e.g. "Undo"). Kept in the store so the toast can
      survive a re-render and still fire the exact callback it was created with. */
  action?: { label: string; onPress: () => void };
};

export type NotificationItem = {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  category: "CRM" | "Mail" | "Finances" | "System";
  href?: string;
};

const STORAGE_KEY = "dawnform-notifications-v2";

/** Never let the queue grow past what fits under the header (audit W12). */
export const MAX_VISIBLE_TOASTS = 3;

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Deal moved to Proposal",
    description: "Contoso Data — Warehouse collaboration suite ($780K) advanced by Maya Chen.",
    timestamp: "12m ago",
    read: false,
    category: "CRM",
    href: "/crm/deals",
  },
  {
    id: "notif-2",
    title: "Flagged transaction",
    description: "Brightside Ads ($4,950) was flagged for review in Finances.",
    timestamp: "1h ago",
    read: false,
    category: "Finances",
    href: "/finances",
  },
  {
    id: "notif-3",
    title: "New message in Inbox",
    description: "Design review follow-up from Elena Rostova.",
    timestamp: "3h ago",
    read: false,
    category: "Mail",
    href: "/mail/inbox",
  },
  {
    id: "notif-4",
    title: "Weekly digest ready",
    description: "Workspace analytics for Nov 19–26 are available.",
    timestamp: "Yesterday",
    read: true,
    category: "System",
    href: "/analytics",
  },
];

type StoreState = {
  toasts: ToastItem[];
  notifications: NotificationItem[];
};

function loadNotifications(): NotificationItem[] {
  if (typeof window === "undefined") return INITIAL_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_NOTIFICATIONS;
    const parsed = JSON.parse(raw) as NotificationItem[];
    return Array.isArray(parsed) ? parsed : INITIAL_NOTIFICATIONS;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

let state: StoreState = {
  toasts: [],
  notifications: loadNotifications(),
};

const listeners = new Set<() => void>();

function emit(persistNotifications = false) {
  if (persistNotifications && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notifications));
    } catch {
      // ignore quota errors
    }
  }
  for (const listener of listeners) listener();
}

export function useToastStore(): StoreState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

export function pushToast(input: {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
  action?: { label: string; onPress: () => void };
}) {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const item: ToastItem = {
    id,
    title: input.title,
    description: input.description,
    variant: input.variant ?? "default",
    action: input.action,
  };
  // Oldest toast is dropped when the cap is reached, so a burst of actions
  // cannot bury the queue under the fold.
  state = { ...state, toasts: [...state.toasts, item].slice(-MAX_VISIBLE_TOASTS) };
  emit(false);

  const duration = input.durationMs ?? 4000;
  if (duration > 0 && typeof window !== "undefined") {
    window.setTimeout(() => {
      dismissToast(id);
    }, duration);
  }
  return id;
}

export function dismissToast(id: string) {
  if (!state.toasts.some((t) => t.id === id)) return;
  state = { ...state, toasts: state.toasts.filter((t) => t.id !== id) };
  emit(false);
}

export function markNotificationRead(id: string) {
  state = {
    ...state,
    notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  };
  emit(true);
}

export function markAllNotificationsRead() {
  state = {
    ...state,
    notifications: state.notifications.map((n) => ({ ...n, read: true })),
  };
  emit(true);
}

export function clearNotifications() {
  state = { ...state, notifications: [] };
  emit(true);
}

export function resetNotifications() {
  state = { ...state, notifications: INITIAL_NOTIFICATIONS };
  emit(true);
}
