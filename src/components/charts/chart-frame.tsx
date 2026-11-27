import type { ReactNode } from "react";

/**
 * Shared chrome for every chart in the suite.
 *
 * Colours are CSS variables, never hex — that is what lets all nine charts re-tint
 * when the skin changes (see `--chart-1…5` in index.css).
 */
export const chartPalette = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export const axisStyle = {
  tickLine: false,
  axisLine: false,
  tick: { fontSize: 12, fill: "var(--muted)" },
} as const;

type LegendEntry = { label: string; color: string };

export function ChartLegend({ items }: { items: LegendEntry[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ background: item.color }}
            aria-hidden
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

type TooltipPayload = {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
  payload?: Record<string, unknown>;
};

/** One tooltip for all nine charts: same surface, border, radius, and number formatting. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
  formatter?: (value: number | string, name: string) => string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div
      className="rounded-xl border px-2.5 py-2 text-xs shadow-lg"
      style={{
        background: "var(--overlay)",
        borderColor: "var(--border)",
        color: "var(--overlay-foreground)",
        backdropFilter: "blur(8px)",
      }}
    >
      {label !== undefined && (
        <p className="mb-1 font-medium" style={{ color: "var(--muted)" }}>
          {label}
        </p>
      )}
      <div className="flex flex-col gap-0.5">
        {payload.map((entry, i) => (
          <div key={`${entry.dataKey ?? entry.name}-${i}`} className="flex items-center gap-2">
            <span
              className="size-1.5 rounded-full"
              style={{ background: entry.color ?? "currentColor" }}
              aria-hidden
            />
            <span className="capitalize opacity-70">{entry.name}</span>
            <span className="ml-auto font-medium tabular-nums">
              {formatter && entry.value !== undefined
                ? formatter(entry.value, String(entry.name))
                : typeof entry.value === "number"
                  ? entry.value.toLocaleString()
                  : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartCard({
  title,
  description,
  kpi,
  delta,
  deltaLabel,
  legend,
  actions,
  children,
  className = "",
  height = 240,
}: {
  title: string;
  description?: string;
  kpi?: string;
  delta?: number | null;
  deltaLabel?: string;
  legend?: LegendEntry[];
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  height?: number;
}) {
  return (
    <section
      className={`card-surface flex flex-col gap-3 rounded-2xl border border-border/70 bg-surface p-4 ${className}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {description && <p className="text-xs text-muted">{description}</p>}
        </div>
        {actions}
      </header>

      {(kpi || legend) && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          {kpi && (
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-semibold tabular-nums tracking-tight">{kpi}</p>
              {delta !== undefined && delta !== null && Math.abs(delta) < 0.1 && (
                <span className="rounded-md bg-surface-tertiary px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted">
                  —
                </span>
              )}
              {delta !== undefined && delta !== null && Math.abs(delta) >= 0.1 && (
                <span
                  className={[
                    "rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
                    delta >= 0
                      ? "bg-success-soft text-success-soft-foreground"
                      : "bg-danger-soft text-danger-soft-foreground",
                  ].join(" ")}
                >
                  {delta >= 0 ? "↗" : "↘"} {Math.abs(delta)}%
                </span>
              )}
              {deltaLabel && <span className="text-xs text-muted">{deltaLabel}</span>}
            </div>
          )}
          {legend && <ChartLegend items={legend} />}
        </div>
      )}

      <div style={{ height }} className="w-full text-foreground">
        {children}
      </div>
    </section>
  );
}
