import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { dismissToast, useToastStore, type ToastVariant } from "../lib/toast-store";

const variantIcon: Record<ToastVariant, React.ComponentType<{ className?: string }>> = {
  default: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

const variantAccent: Record<ToastVariant, string> = {
  default: "text-foreground",
  success: "text-emerald-500",
  warning: "text-amber-500",
  danger: "text-rose-500",
};

export function ToastViewport() {
  const { toasts } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      /* Pinned top-right, below the 64px header. Toasts used to stack bottom-right
         and sat on top of table "Amount / Action" columns (audit W12); the bottom
         right is where table row actions live on every page. */
      className="pointer-events-none fixed top-20 right-0 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:right-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const Icon = variantIcon[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-lg"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${variantAccent[toast.variant]}`} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-foreground">{toast.title}</div>
              {toast.description ? (
                <div className="mt-0.5 text-xs text-muted">{toast.description}</div>
              ) : null}
            </div>
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onPress();
                  dismissToast(toast.id);
                }}
                className="shrink-0 self-center rounded-lg border border-border px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-surface-secondary"
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label={`Dismiss ${toast.title}`}
              onClick={() => dismissToast(toast.id)}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
