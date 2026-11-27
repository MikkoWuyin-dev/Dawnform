import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Button, cn } from "@heroui/react";

export function Delta({ value, goodWhenUp = true }: { value: number | null; goodWhenUp?: boolean }) {
  // Below a tenth of a percent the arrow is noise — show a neutral dash instead.
  if (value === null || Math.abs(value) < 0.1) {
    return (
      <span className="inline-flex items-center rounded-md bg-surface-tertiary px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted">
        —
      </span>
    );
  }

  const up = value >= 0;
  const isGood = up === goodWhenUp;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
        isGood
          ? "bg-success-soft text-success-soft-foreground"
          : "bg-danger-soft text-danger-soft-foreground",
      )}
    >
      <Icon className="size-3" strokeWidth={2.4} />
      {Math.abs(value)}%
    </span>
  );
}

export function KpiCard({
  label,
  value,
  delta,
  goodWhenUp = true,
  hint,
}: {
  label: string;
  value: string;
  delta: number | null;
  goodWhenUp?: boolean;
  hint?: string;
}) {
  return (
    <div className="card-surface flex flex-col gap-2 rounded-2xl border border-border/70 bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
        <Delta value={delta} goodWhenUp={goodWhenUp} />
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "card-surface flex flex-col rounded-2xl border border-border/70 bg-surface",
        className,
      )}
    >
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold tracking-tight">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("flex-1 p-4 sm:p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export function ProgressRow({
  label,
  value,
  percent,
}: {
  label: string;
  value?: string;
  percent: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-foreground">{label}</span>
        <span className="tabular-nums text-muted">{value ?? `${percent}%`}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tertiary">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/**
 * One empty state for every filtered list in the kit (audit W7).
 *
 * The DataGrid already did this well — name the cause, offer the next step —
 * so it is now the pattern rather than a one-off. A list with no way back out
 * is the dead end this removes.
 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}
    >
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="max-w-sm text-xs text-muted">{description}</p>}
      {action && (
        <Button size="sm" variant="secondary" onPress={action.onPress}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
