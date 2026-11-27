import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import {
  clearNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  pushToast,
  resetNotifications,
  useToastStore,
} from "../lib/toast-store";
import { Sheet } from "./sheet";

export function NotificationCenter() {
  const navigate = useNavigate();
  const { notifications } = useToastStore();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <>
      <span className="relative inline-flex">
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={`Notifications (${unreadCount} unread)`}
          onPress={() => setOpen(true)}
        >
          <Bell className="size-4" />
        </Button>
        {unreadCount > 0 ? (
          <span
            aria-hidden
            className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-accent-foreground"
          >
            {unreadCount}
          </span>
        ) : null}
      </span>

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Notification Center"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-colors ${
                  filter === "all"
                    ? "bg-foreground text-background"
                    : "text-muted hover:bg-surface-secondary hover:text-foreground"
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-colors ${
                  filter === "unread"
                    ? "bg-foreground text-background"
                    : "text-muted hover:bg-surface-secondary hover:text-foreground"
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  pushToast({
                    title: "Workspace synced",
                    description: "All local demo stores are up to date.",
                    variant: "success",
                  });
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Test toast
              </Button>
              <Button size="sm" variant="secondary" onPress={markAllNotificationsRead}>
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {visible.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  markNotificationRead(item.id);
                  if (item.href) {
                    setOpen(false);
                    navigate(item.href);
                  }
                }}
                className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors ${
                  item.read
                    ? "border-border bg-surface opacity-75 hover:opacity-100"
                    : "border-accent/40 bg-surface-secondary/50 hover:bg-surface-secondary"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!item.read ? <span className="h-2 w-2 rounded-full bg-accent" /> : null}
                    <span className="text-sm font-medium text-foreground">{item.title}</span>
                  </div>
                  <Chip size="sm" variant="soft">
                    {item.category}
                  </Chip>
                </div>
                <p className="text-xs text-muted">{item.description}</p>
                <span className="text-xs text-muted">{item.timestamp}</span>
              </button>
            ))}

            {visible.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted">
                No {filter === "unread" ? "unread " : ""}notifications.
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <Button size="sm" variant="secondary" onPress={resetNotifications}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <Button size="sm" variant="danger-soft" onPress={clearNotifications}>
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </Button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
