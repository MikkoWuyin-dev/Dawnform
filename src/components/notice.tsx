import type { ReactNode } from "react";

export type NoticeVariant = "info" | "success" | "warning" | "danger";

const variantStyles: Record<NoticeVariant, string> = {
  info: "border-accent/30 bg-accent-soft/30 text-foreground",
  success: "border-success/30 bg-success-soft/30 text-foreground",
  warning: "border-warning/40 bg-warning-soft/30 text-foreground",
  danger: "border-danger/35 bg-danger-soft/25 text-foreground",
};

export interface NoticeProps {
  title: string;
  children?: ReactNode;
  variant?: NoticeVariant;
  className?: string;
}

/** Inline feedback for persistent status, validation, or callout messages. */
export function Notice({ title, children, variant = "info", className = "" }: NoticeProps) {
  const urgent = variant === "danger";
  return (
    <div
      role={urgent ? "alert" : "status"}
      aria-live={urgent ? "assertive" : "polite"}
      className={`rounded-xl border px-3.5 py-3 text-sm ${variantStyles[variant]} ${className}`.trim()}
    >
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}
