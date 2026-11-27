import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Columns3,
  Copy,
  Download,
  MoreHorizontal,
  Search,
  ArrowUpDown,
  ExternalLink,
} from "lucide-react";
import {
  Button,
  Dropdown,
  Label,
  ListBox,
  Select,
  Table,
  Tabs,
} from "@heroui/react";
import { downloadCsv } from "../lib/csv";
import { PersonAvatar } from "../components/person-avatar";
import { ChartTooltip } from "../components/charts/chart-frame";
import { Delta, EmptyState, KpiCard, ProgressRow, SectionCard, StatBlock } from "../components/widgets";
import {
  employees,
  orders,
  salesRanges,
  salesSeries,
  trafficSplit,
} from "../data/mock";
import { employeesDirectory } from "../data/employees";
import { pushToast } from "../lib/toast-store";

/* SVG accepts CSS vars, so the charts re-tint with the active skin. */
const ACCENT = "var(--accent)";
const MINT = "var(--success)";

const RANGE_MONTHS: Record<string, number> = { "2m": 2, "4m": 4, "6m": 6, "12m": 12 };

function SalesPerformance() {
  const [range, setRange] = useState("2m");
  // Each range is a window of the most recent months, compared with the
  // equally long window immediately before it.
  const months = RANGE_MONTHS[range] ?? 2;
  const points = useMemo(() => salesSeries.slice(-months), [months]);
  const previous = useMemo(() => salesSeries.slice(-2 * months, -months), [months]);
  const revenue = points.reduce((sum, p) => sum + p.revenue, 0);
  const expenses = points.reduce((sum, p) => sum + p.expenses, 0);
  const best = points.reduce((a, b) => (b.revenue > a.revenue ? b : a), points[0]);
  const rangeLabel = salesRanges.find((r) => r.id === range)?.label ?? "Last 2 months";
  const prevRevenue = previous.reduce((sum, p) => sum + p.revenue, 0);
  const delta =
    previous.length === 0
      ? null
      : Math.round(((revenue - prevRevenue) / prevRevenue) * 1000) / 10;

  return (
    <SectionCard
      title="Sales Performance"
      actions={
        <>
        <Label className="text-xs font-medium text-foreground">Sales range</Label>
        <Select
          className="w-40"
          value={range}
          onChange={(key) => setRange(String(key))}
        >
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {salesRanges.map((r) => (
                <ListBox.Item key={r.id} id={r.id}>
                  <Label>{r.label}</Label>
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
        </>
      }
      className="lg:col-span-2"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline gap-3">
          <p className="text-3xl font-semibold tabular-nums tracking-tight">
            ${revenue.toLocaleString("en-US")}
          </p>
          <Delta value={delta} />
          <span className="text-xs text-muted">
            revenue · {rangeLabel.toLowerCase()}
            {previous.length > 0 ? ` vs prior ${months} months` : ""}
          </span>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ACCENT} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={ACCENT} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={MINT} stopOpacity={0.24} />
                  <stop offset="100%" stopColor={MINT} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "var(--muted)" }}
                dy={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={56}
                tick={{ fontSize: 12, fill: "var(--muted)" }}
                tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
              />
              <Tooltip
                cursor={{ stroke: ACCENT, strokeOpacity: 0.35, strokeDasharray: "4 4" }}
                content={<ChartTooltip formatter={(v) => `$${Number(v).toLocaleString("en-US")}`} />}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke={MINT}
                strokeWidth={2}
                fill="url(#expenseFill)"
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={ACCENT}
                strokeWidth={2.2}
                fill="url(#revenueFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-border/60 pt-3">
          <div>
            <StatBlock
              label="Average / month"
              value={`$${Math.round(revenue / points.length).toLocaleString("en-US")}`}
            />
            <p className="text-xs text-muted">{points.length} months shown</p>
          </div>
          <div>
            <StatBlock label="Best month" value={`${best.month} · $${best.revenue.toLocaleString("en-US")}`} />
            <p className="text-xs text-muted">highest revenue</p>
          </div>
          <div>
            <StatBlock label="Expenses" value={`$${expenses.toLocaleString("en-US")}`} />
            <p className="text-xs text-muted">
              {Math.round((expenses / revenue) * 100)}% of revenue
            </p>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

function TrafficSource() {
  const total = trafficSplit.reduce((sum, s) => sum + s.value, 0);
  return (
    <SectionCard title="Traffic Source">
      <div className="flex flex-col gap-4">
        <div className="relative mx-auto h-44 w-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={trafficSplit}
                dataKey="value"
                nameKey="name"
                innerRadius={62}
                outerRadius={84}
                paddingAngle={2}
                cornerRadius={5}
                startAngle={90}
                endAngle={-270}
                /* A hairline in the surface colour keeps the two segments from
                   fusing into a crescent when the split is lopsided. */
                stroke="var(--surface)"
                strokeWidth={2}
              >
                {/* paint comes from the fixture's own token, so the data and the
                    drawing cannot drift apart */}
                {trafficSplit.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip formatter={(v) => Number(v).toLocaleString("en-US")} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-lg font-semibold tabular-nums">{total.toLocaleString()}</p>
            <p className="text-xs text-muted">Sessions</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {trafficSplit.map((slice) => (
            <ProgressRow
              key={slice.name}
              label={slice.name}
              value={`${Math.round((slice.value / total) * 100)}%`}
              percent={Math.round((slice.value / total) * 100)}
            />
          ))}
          <p className="mt-1 text-xs text-muted">
            {total.toLocaleString()} sessions · {trafficSplit[0].value.toLocaleString()} organic,{" "}
            {trafficSplit[1].value.toLocaleString()} paid
          </p>
        </div>
      </div>
    </SectionCard>
  );
}

type DashCol = "email" | "role" | "type";

function EmployeesTable() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "name-desc" | "role" | "id">("name");
  const [hidden, setHidden] = useState<DashCol[]>([]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = !q
      ? [...employees]
      : employees.filter(
          (e) =>
            e.person.name.toLowerCase().includes(q) ||
            e.role.toLowerCase().includes(q) ||
            e.id.includes(q),
        );
    return filtered.sort((a, b) => {
      if (sort === "name") return a.person.name.localeCompare(b.person.name);
      if (sort === "name-desc") return b.person.name.localeCompare(a.person.name);
      if (sort === "role") return a.role.localeCompare(b.role);
      return b.id.localeCompare(a.id);
    });
  }, [query, sort]);

  const show = (c: DashCol) => !hidden.includes(c);

  return (
    <SectionCard
      title="All Employees"
      description={`${employees.length} of ${employeesDirectory.length} directory members — open the Directory for the full list`}
      bodyClassName="p-0 pt-3 sm:p-0 sm:pt-3"
    >
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-5">
        <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded-xl border border-border/70 bg-field px-3 py-1.5">
          <Search className="size-4 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search employees"
            aria-label="Search employees"
            className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
          />
        </div>
        <Select
          className="w-36"
          aria-label="Sort employees"
          value={sort}
          onChange={(key) => setSort(key as typeof sort)}
        >
          <Select.Trigger>
            <ArrowUpDown className="size-3.5 text-muted" />
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              <ListBox.Item id="name" textValue="Name A–Z"><Label>Name A–Z</Label></ListBox.Item>
              <ListBox.Item id="name-desc" textValue="Name Z–A"><Label>Name Z–A</Label></ListBox.Item>
              <ListBox.Item id="role" textValue="Role"><Label>Role</Label></ListBox.Item>
              <ListBox.Item id="id" textValue="Newest worker ID"><Label>Newest worker ID</Label></ListBox.Item>
            </ListBox>
          </Select.Popover>
        </Select>
        <Dropdown>
          <Dropdown.Trigger
            aria-label="Choose columns"
            className="button button--sm button--secondary inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-2.5 py-1.5 text-xs font-medium"
          >
            <Columns3 className="size-3.5" />
            Columns
          </Dropdown.Trigger>
          <Dropdown.Popover placement="bottom end">
            <Dropdown.Menu
              aria-label="Toggle columns"
              selectionMode="multiple"
              selectedKeys={(["email", "role", "type"] as DashCol[]).filter((column) => !hidden.includes(column))}
              onSelectionChange={(keys: "all" | Set<React.Key>) => {
                const visible = keys === "all" ? ["email", "role", "type"] : [...keys];
                setHidden((["email", "role", "type"] as DashCol[]).filter((column) => !visible.includes(column)));
              }}
            >
              <Dropdown.Item id="email" textValue="Email">Email</Dropdown.Item>
              <Dropdown.Item id="role" textValue="Role">Role</Dropdown.Item>
              <Dropdown.Item id="type" textValue="Worker type">Worker type</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </div>

      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="All employees" className="min-w-[640px]">
            <Table.Header>
              <Table.Column isRowHeader className="w-28">Worker ID</Table.Column>
              <Table.Column className="w-64">Member</Table.Column>
              {show("role") && <Table.Column>Role</Table.Column>}
              {show("type") && <Table.Column className="w-32">Worker Type</Table.Column>}
              <Table.Column className="w-20">Actions</Table.Column>
            </Table.Header>
            <Table.Body>
              {rows.length === 0 ? (
                <Table.Row id="empty">
                  <Table.Cell colSpan={3 + Number(show("role")) + Number(show("type"))}>
                    <EmptyState
                      title={`No employees match “${query.trim()}”`}
                      description={`${employees.length} people are listed in the team table; the search filters this panel only.`}
                      action={{ label: "Clear search", onPress: () => setQuery("") }}
                    />
                  </Table.Cell>
                </Table.Row>
              ) : null}
              {rows.map((row) => (
                <Table.Row key={row.id} id={row.id}>
                  <Table.Cell>
                    <span className="text-xs tabular-nums text-muted">#{row.id}</span>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex items-center gap-2.5">
                      <PersonAvatar person={row.person} />
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-sm font-medium">{row.person.name}</p>
                        {show("email") && (
                          <p className="truncate text-xs text-muted">{row.person.email}</p>
                        )}
                      </div>
                    </div>
                  </Table.Cell>
                  {show("role") && (
                    <Table.Cell>
                      <span className="text-sm">{row.role}</span>
                    </Table.Cell>
                  )}
                  {show("type") && (
                    <Table.Cell>
                      <span className="rounded-md bg-surface-tertiary px-2 py-0.5 text-xs text-muted">
                        {row.type}
                      </span>
                    </Table.Cell>
                  )}
                  <Table.Cell>
                    <Dropdown>
                      <Dropdown.Trigger
                        aria-label={`Actions for ${row.person.name}`}
                        className="button button--icon-only button--ghost inline-flex size-8 items-center justify-center rounded-xl text-muted hover:bg-surface-secondary hover:text-foreground"
                      >
                        <MoreHorizontal className="size-4" />
                      </Dropdown.Trigger>
                      <Dropdown.Popover placement="bottom end">
                        <Dropdown.Menu
                          aria-label={`Actions for ${row.person.name}`}
                          onAction={(key) => {
                            if (String(key) === "directory") {
                              navigate("/employees");
                            }
                            if (String(key) === "copy") {
                              void navigator.clipboard?.writeText(row.id);
                              pushToast({
                                title: "Worker ID copied",
                                description: row.id,
                                variant: "success",
                              });
                            }
                          }}
                        >
                          <Dropdown.Item id="directory">
                            <span className="flex items-center gap-2">
                              <ExternalLink className="size-3.5" />
                              Open in Directory
                            </span>
                          </Dropdown.Item>
                          <Dropdown.Item id="copy">
                            <span className="flex items-center gap-2">
                              <Copy className="size-3.5" />
                              Copy worker ID
                            </span>
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown.Popover>
                    </Dropdown>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-3 sm:px-5">
        <p className="text-xs text-muted">
          Showing {rows.length} of {employeesDirectory.length} directory members
        </p>
        <Link
          to="/employees"
          className="text-xs font-medium text-accent-text underline-offset-2 hover:underline"
        >
          Open the full Directory →
        </Link>
      </div>
    </SectionCard>
  );
}

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

const MONTHLY = salesSeries.map((p) => ({
  ...p,
  profit: p.revenue - p.expenses,
}));

const EXPENSE_CATEGORIES = [
  { name: "Payroll", share: 0.46 },
  { name: "Cloud & tooling", share: 0.19 },
  { name: "Marketing", share: 0.17 },
  { name: "Office & travel", share: 0.12 },
  { name: "Other", share: 0.06 },
];

function MonthlyTable() {
  const totals = MONTHLY.reduce(
    (acc, m) => ({
      revenue: acc.revenue + m.revenue,
      expenses: acc.expenses + m.expenses,
      profit: acc.profit + m.profit,
    }),
    { revenue: 0, expenses: 0, profit: 0 },
  );

  return (
    <SectionCard
      title="Month by month"
      description="Every month in the current fiscal year. Totals are calculated from the rows above."
      bodyClassName="p-0 sm:p-0"
    >
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Monthly revenue, expenses and profit" className="min-w-[520px]">
            <Table.Header>
              <Table.Column isRowHeader>Month</Table.Column>
              <Table.Column className="text-right">Revenue</Table.Column>
              <Table.Column className="text-right">Expenses</Table.Column>
              <Table.Column className="text-right">Profit</Table.Column>
            </Table.Header>
            <Table.Body>
              {MONTHLY.map((m) => (
                <Table.Row key={m.month} id={m.month}>
                  <Table.Cell><span className="text-sm font-medium">{m.month}</span></Table.Cell>
                  <Table.Cell><span className="text-sm tabular-nums">{money(m.revenue)}</span></Table.Cell>
                  <Table.Cell><span className="text-sm tabular-nums text-muted">{money(m.expenses)}</span></Table.Cell>
                  <Table.Cell><span className="text-sm tabular-nums font-medium">{money(m.profit)}</span></Table.Cell>
                </Table.Row>
              ))}
              <Table.Row id="totals">
                <Table.Cell><span className="text-sm font-semibold">Year to date</span></Table.Cell>
                <Table.Cell><span className="text-sm font-semibold tabular-nums">{money(totals.revenue)}</span></Table.Cell>
                <Table.Cell><span className="text-sm font-semibold tabular-nums">{money(totals.expenses)}</span></Table.Cell>
                <Table.Cell><span className="text-sm font-semibold tabular-nums">{money(totals.profit)}</span></Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </SectionCard>
  );
}

export default function DashboardPage() {
  const [tab, setTab] = useState("overview");
  const [kpiRange, setKpiRange] = useState<"2m" | "4m" | "6m" | "12m">("12m");

  const kpiMonths = RANGE_MONTHS[kpiRange];
  const kpiPoints = salesSeries.slice(-kpiMonths);
  // Same-length window immediately before the selected one; a full 12-month
  // range has nothing to compare against, so the delta is honestly "—".
  const kpiPrevPoints = salesSeries.slice(-2 * kpiMonths, -kpiMonths);
  const sumBy = (rows: { revenue: number; expenses: number }[], key: "revenue" | "expenses") =>
    rows.reduce((total, row) => total + row[key], 0);
  const pctDelta = (current: number, prior: number | null) =>
    prior === null || prior === 0 ? null : Math.round(((current - prior) / prior) * 1000) / 10;

  const kpiRevenue = sumBy(kpiPoints, "revenue");
  const kpiExpenses = sumBy(kpiPoints, "expenses");
  const kpiProfit = kpiRevenue - kpiExpenses;
  const kpiSales = orders.length;
  const kpiRangeLabel = salesRanges.find((r) => r.id === kpiRange)?.label ?? "Last 12 months";

  const kpiDeltas = kpiPrevPoints.length
    ? {
        revenue: pctDelta(kpiRevenue, sumBy(kpiPrevPoints, "revenue")),
        expenses: pctDelta(kpiExpenses, sumBy(kpiPrevPoints, "expenses")),
        profit: pctDelta(
          kpiProfit,
          sumBy(kpiPrevPoints, "revenue") - sumBy(kpiPrevPoints, "expenses"),
        ),
        // The demo fixtures carry no per-period order counts, so this one is
        // reported as unknown rather than invented.
        sales: null as number | null,
      }
    : { revenue: null, expenses: null, profit: null, sales: null };
  const deltaText = (value: number | null) =>
    value === null ? "—" : `${value > 0 ? "+" : ""}${value}%`;

  const exportCurrent = () => {
    if (tab === "sales") {
      downloadCsv(
        "dashboard-sales.csv",
        ["Month", "Revenue", "Expenses", "Profit"],
        MONTHLY.map((m) => [m.month, String(m.revenue), String(m.expenses), String(m.profit)]),
      );
    } else if (tab === "expenses") {
      downloadCsv(
        "dashboard-expenses.csv",
        ["Category", "Share of expenses", "Amount"],
        EXPENSE_CATEGORIES.map((c) => [
          c.name,
          `${Math.round(c.share * 100)}%`,
          // must match the ProgressRow above: the same derived period total,
          // not the constant this export used before the KPIs were derived
          String(Math.round(kpiExpenses * c.share)),
        ]),
      );
    } else if (tab === "monthly") {
      downloadCsv(
        "dashboard-monthly.csv",
        ["Month", "Revenue", "Expenses", "Profit"],
        MONTHLY.map((m) => [m.month, String(m.revenue), String(m.expenses), String(m.profit)]),
      );
    } else {
      downloadCsv(
        "dashboard-overview.csv",
        ["Metric", "Value", "Change vs previous period"],
        [
          ["Revenue", money(kpiRevenue), deltaText(kpiDeltas.revenue)],
          ["Expenses", money(kpiExpenses), deltaText(kpiDeltas.expenses)],
          ["Sales", String(kpiSales), deltaText(kpiDeltas.sales)],
          ["Profit", money(kpiProfit), deltaText(kpiDeltas.profit)],
          ["Employees shown", String(employees.length), ""],
        ],
      );
    }
    pushToast({
      title: "Export ready",
      description: `Downloaded the ${tab} view as CSV.`,
      variant: "success",
    });
  };

  return (
    <Tabs
      selectedKey={tab}
      onSelectionChange={(key) => setTab(String(key))}
      variant="primary"
      className="items-stretch"
    >
      {/* page tabs + export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs.ListContainer className="max-w-full overflow-x-auto">
        <Tabs.List aria-label="Dashboard views" className="w-max">
          <Tabs.Tab id="overview">
            Overview
            <Tabs.Indicator />
          </Tabs.Tab>
          <Tabs.Tab id="sales">
            Sales
            <Tabs.Indicator />
          </Tabs.Tab>
          <Tabs.Tab id="expenses">
            Expenses
            <Tabs.Indicator />
          </Tabs.Tab>
          <Tabs.Tab id="monthly">
            Monthly
            <Tabs.Indicator />
          </Tabs.Tab>
        </Tabs.List>
        </Tabs.ListContainer>
        <Button size="sm" variant="secondary" className="ml-auto" onPress={exportCurrent}>
          <Download className="size-3.5" /> Download
        </Button>
      </div>

      <Tabs.Panel id="overview" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label className="text-xs font-medium text-foreground">Period</Label>
          <Select
            className="w-40"
            value={kpiRange}
            onChange={(key) => setKpiRange(String(key) as "2m" | "4m" | "6m" | "12m")}
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {salesRanges.map((r) => (
                  <ListBox.Item key={r.id} id={r.id}>
                    <Label>{r.label}</Label>
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Revenue"
            value={money(kpiRevenue)}
            delta={kpiDeltas.revenue}
            goodWhenUp
            hint={kpiPrevPoints.length ? `vs prior ${kpiMonths} months` : "no prior window in range"}
          />
          <KpiCard
            label="Expenses"
            value={money(kpiExpenses)}
            delta={kpiDeltas.expenses}
            goodWhenUp={false}
            hint={kpiPrevPoints.length ? `vs prior ${kpiMonths} months` : "no prior window in range"}
          />
          <KpiCard
            label="Sales"
            value={String(kpiSales)}
            delta={kpiDeltas.sales}
            goodWhenUp
            hint={`${orders.length} open orders · ${kpiRangeLabel.toLowerCase()}`}
          />
          <KpiCard
            label="Profit"
            value={money(kpiProfit)}
            delta={kpiDeltas.profit}
            goodWhenUp
            hint="revenue − expenses, same window"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <SalesPerformance />
          <TrafficSource />
        </div>

        <EmployeesTable />
      </Tabs.Panel>

      <Tabs.Panel id="sales" className="flex flex-col gap-5">
        <div className="grid gap-4 lg:grid-cols-3">
          <SalesPerformance />
          <SectionCard title="Top months by revenue" description="Ranked from the monthly series">
            <ol className="flex flex-col gap-3">
              {[...MONTHLY]
                .sort((a, b) => b.revenue - a.revenue)
                .slice(0, 5)
                .map((m, i) => (
                  <li key={m.month} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2.5">
                      <span className="grid size-5 place-items-center rounded-md bg-surface-tertiary text-xs font-semibold text-muted">
                        {i + 1}
                      </span>
                      {m.month}
                    </span>
                    <span className="tabular-nums font-medium">{money(m.revenue)}</span>
                  </li>
                ))}
            </ol>
          </SectionCard>
        </div>
        <MonthlyTable />
      </Tabs.Panel>

      <Tabs.Panel id="expenses" className="flex flex-col gap-5">
        <div className="grid gap-4 lg:grid-cols-3">
          <SectionCard
            title="Where expenses go"
            description={`Modelled split of the ${money(kpiExpenses)} period total, by category share`}
            className="lg:col-span-2"
          >
            <div className="flex flex-col gap-3">
              {EXPENSE_CATEGORIES.map((c) => (
                <ProgressRow
                  key={c.name}
                  label={c.name}
                  value={money(Math.round(kpiExpenses * c.share))}
                  percent={Math.round(c.share * 100)}
                />
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Expense health">
            <div className="flex flex-col gap-4 text-sm">
              <StatBlock label="Period expenses" value={money(kpiExpenses)} />
              <p className="text-muted">
                {kpiDeltas.expenses === null
                  ? `Expenses are ${Math.round((kpiExpenses / kpiRevenue) * 100)}% of revenue over ${kpiRangeLabel.toLowerCase()} — this range has no prior window to compare against.`
                  : `Expenses ${kpiDeltas.expenses >= 0 ? "grew" : "fell"} ${Math.abs(kpiDeltas.expenses)}% against the prior ${kpiMonths} months — the expense ratio is ${Math.round((kpiExpenses / kpiRevenue) * 100)}% of revenue.`}
              </p>
              <p className="text-muted">
                Marketing is the only category above plan this month; payroll and cloud are
                tracking to budget.
              </p>
            </div>
          </SectionCard>
        </div>
        <MonthlyTable />
      </Tabs.Panel>

      <Tabs.Panel id="monthly" className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <SectionCard title="Revenue, year to date">
            <StatBlock label="All 12 months" value={money(MONTHLY.reduce((a, m) => a + m.revenue, 0))} />
          </SectionCard>
          <SectionCard title="Expenses, year to date">
            <StatBlock label="All 12 months" value={money(MONTHLY.reduce((a, m) => a + m.expenses, 0))} />
          </SectionCard>
          <SectionCard title="Profit, year to date">
            <StatBlock label="All 12 months" value={money(MONTHLY.reduce((a, m) => a + m.profit, 0))} />
          </SectionCard>
        </div>
        <MonthlyTable />
      </Tabs.Panel>
    </Tabs>
  );
}
