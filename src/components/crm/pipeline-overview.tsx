import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, Calendar, TrendingUp } from "lucide-react";
import { Chip } from "@heroui/react";
import {
  CREATED_VS_CLOSED,
  DAYS_TO_CLOSE,
  DEAL_STAGES,
  WEIGHTED_FORECAST,
  formatCurrencyK,
  type Account,
  type Deal,
} from "../../data/crm";
import { useCrmState } from "../../lib/crm-store";

export function PipelineOverview({
  onSelectAccount,
  onSelectDeal,
}: {
  onSelectAccount: (account: Account) => void;
  onSelectDeal: (deal: Deal) => void;
}) {
  const { deals, accounts } = useCrmState();

  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const wonDeals = deals.filter((d) => d.stage === "won");
  const lostDeals = deals.filter((d) => d.stage === "lost");
  const openValueK = openDeals.reduce((sum, d) => sum + d.value, 0);
  const wonValueK = wonDeals.reduce((sum, d) => sum + d.value, 0);
  const lostValueK = lostDeals.reduce((sum, d) => sum + d.value, 0);
  const decided = wonDeals.length + lostDeals.length;
  const winRate = decided > 0 ? Math.round((wonDeals.length / decided) * 100) : 67;

  const funnelStages = DEAL_STAGES.filter((s) => s.id !== "lost").map((s) => {
    const stageValue = deals
      .filter((d) => d.stage === s.id)
      .reduce((sum, d) => sum + d.value, 0);
    const totalAll = Math.max(
      1,
      deals.filter((d) => d.stage !== "lost").reduce((sum, d) => sum + d.value, 0),
    );
    return {
      ...s,
      valueK: stageValue,
      pct: Math.round((stageValue / totalAll) * 100),
    };
  });

  const topAccounts = [...accounts].sort((a, b) => b.pipelineValue - a.pipelineValue).slice(0, 4);
  const topOpportunities = [...openDeals].sort((a, b) => b.value - a.value).slice(0, 4);

  const kpis = [
    {
      label: "Pipeline",
      value: formatCurrencyK(openValueK),
      sub: `${openDeals.length} open · ${formatCurrencyK(wonValueK)} won`,
      badge: "+8%",
    },
    {
      label: "Meetings Today",
      value: "5",
      sub: "Fabrikam Pay · Adatum Creative",
    },
    {
      label: "Lost This Quarter",
      value: String(lostDeals.length),
      sub: `${formatCurrencyK(lostValueK)} · ${lostDeals[0]?.accountName ?? "None"}`,
    },
    {
      label: "Win Rate",
      value: `${winRate}%`,
      sub: `${wonDeals.length} won · ${lostDeals.length} lost`,
      badge: "+4%",
    },
    {
      label: "At Risk",
      value: "2",
      sub: `$549K slipping · 2 of ${openDeals.length} open`,
    },
    {
      label: "Overdue Follow-ups",
      value: "5",
      sub: "Wingtip Design · Contoso Data past due",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">Pipeline</h2>
          <p className="text-xs text-muted">Coverage, velocity, and follow-through this quarter.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs text-muted">
          <Calendar className="h-3.5 w-3.5" />
          <span>10/28/2026 – 11/26/2026</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-surface p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">{k.label}</span>
              {k.badge ? (
                <Chip size="sm" variant="soft" color="success">
                  {k.badge}
                </Chip>
              ) : null}
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground">{k.value}</div>
            <div className="truncate text-xs text-muted">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Created vs Closed</h3>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-1)" }} />
                Created
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-2)" }} />
                Closed
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CREATED_VS_CLOSED} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="created" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="closed" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Days to Close</h3>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-1)" }} />
                Typical
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-3)" }} />
                Slow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-5)" }} />
                Stalled
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={DAYS_TO_CLOSE} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}d`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Line type="monotone" dataKey="typical" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="slow" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="stalled" stroke="var(--chart-5)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Weighted Forecast</h3>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-foreground">
              <TrendingUp className="h-3.5 w-3.5 text-muted" />
              $6M
            </span>
          </div>
          <div className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-secondary">
            {WEIGHTED_FORECAST.map((seg) => (
              <div
                key={seg.label}
                style={{ width: `${seg.pct}%`, background: seg.token }}
                title={`${seg.label}: ${seg.value} (${seg.pct}%)`}
              />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {WEIGHTED_FORECAST.map((seg) => (
              <div key={seg.label} className="rounded-xl border border-border bg-surface-secondary/50 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ background: seg.token }} />
                  {seg.label}
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-base font-semibold text-foreground">{seg.value}</span>
                  <span className="text-xs text-muted">{seg.pct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Pipeline Funnel</h3>
          <div className="flex flex-col gap-2.5">
            {funnelStages.map((s) => (
              <div key={s.id} className="flex items-center gap-3 text-xs">
                <span className="w-24 shrink-0 font-medium text-foreground">{s.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-secondary">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(4, s.pct)}%`, background: "var(--chart-1)" }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right font-medium text-foreground">
                  {formatCurrencyK(s.valueK)}
                </span>
                <span className="w-9 shrink-0 text-right text-muted">{s.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Accounts</h3>
          <div className="flex flex-col divide-y divide-border">
            {topAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onSelectAccount(acc)}
                className="flex items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-surface-secondary/50 rounded-lg px-2 -mx-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-secondary text-xs font-semibold text-foreground">
                    {acc.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">{acc.name}</div>
                    <div className="truncate text-xs text-muted">
                      {acc.openDeals} open · {acc.industry[0]}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrencyK(acc.pipelineValue)}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Opportunities</h3>
          <div className="flex flex-col divide-y divide-border">
            {topOpportunities.map((deal) => (
              <button
                key={deal.id}
                type="button"
                onClick={() => onSelectDeal(deal)}
                className="flex items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-surface-secondary/50 rounded-lg px-2 -mx-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-secondary text-xs font-semibold text-foreground">
                    {deal.accountName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">{deal.title}</div>
                    <div className="truncate text-xs text-muted">
                      {deal.accountName} · {deal.ownerName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrencyK(deal.value)}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
