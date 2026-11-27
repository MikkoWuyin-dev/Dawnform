import { useMemo, useState } from "react";
import { EmptyState } from "../components/widgets";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Search } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import {
  EXPENSE_CATEGORIES,
  MONTHLY_CASHFLOW,
  TRANSACTIONS,
  formatUsd,
  type Transaction,
  type TransactionStatus,
} from "../data/finances";
import { downloadCsv } from "../lib/csv";
import { Sheet } from "../components/sheet";

const statusColor: Record<TransactionStatus, "success" | "warning" | "danger"> = {
  Completed: "success",
  Pending: "warning",
  Flagged: "danger",
};

export default function FinancesPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | TransactionStatus>("All");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRANSACTIONS.filter((tx) => {
      if (statusFilter !== "All" && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.merchant.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.account.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q)
      );
    });
  }, [query, statusFilter]);

  const totalInflow = TRANSACTIONS.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalOutflow = TRANSACTIONS.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const netCashflow = totalInflow - totalOutflow;
  const pendingCount = TRANSACTIONS.filter((t) => t.status !== "Completed").length;

  const handleExport = () => {
    downloadCsv(
      "finances-transactions.csv",
      ["Date", "Merchant", "Category", "Account", "Status", "Type", "Amount (USD)", "Reference"],
      filtered.map((t) => [
        t.date,
        t.merchant,
        t.category,
        t.account,
        t.status,
        t.type,
        t.type === "income" ? t.amount : -t.amount,
        t.reference,
      ]),
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="text-xs font-medium text-muted">Net Cashflow</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{formatUsd(netCashflow)}</div>
          <div className="mt-1 text-xs text-muted">November 2026</div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="text-xs font-medium text-muted">Monthly Inflow</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{formatUsd(totalInflow)}</div>
          <div className="mt-1 text-xs text-muted">3 enterprise payouts</div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="text-xs font-medium text-muted">Monthly Outflow</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{formatUsd(totalOutflow)}</div>
          <div className="mt-1 text-xs text-muted">Payroll, infra &amp; SaaS</div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="text-xs font-medium text-muted">Needs Review</div>
          <div className="mt-1 text-2xl font-semibold text-foreground">{pendingCount}</div>
          <div className="mt-1 text-xs text-muted">Pending or flagged</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Cashflow (Inflow vs Outflow)</h2>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-1)" }} />
                Inflow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "var(--chart-2)" }} />
                Outflow
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_CASHFLOW} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}K`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="inflow" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outflow" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Expense Breakdown</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={EXPENSE_CATEGORIES} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}K`}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  tick={{ fontSize: 12, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  width={90}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="amount" fill="var(--chart-3)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              aria-label="Search transactions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search merchant, category, ref..."
              className="h-9 w-full rounded-xl border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1">
            {(["All", "Completed", "Pending", "Flagged"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? "bg-foreground text-background"
                    : "text-muted hover:bg-surface-secondary hover:text-foreground"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <Button size="sm" variant="secondary" onPress={handleExport}>
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="border-b border-border text-xs font-medium text-muted">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Merchant</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-0">
                  <EmptyState
                    title="No transactions match those filters"
                    description={
                      query
                        ? "Nothing matched “" + query.trim() + "”. Try a merchant, category or reference."
                        : "Only " + statusFilter + " transactions are shown, and none remain."
                    }
                    action={{
                      label: "Clear search and filters",
                      onPress: () => {
                        setQuery("");
                        setStatusFilter("All");
                      },
                    }}
                  />
                </td>
              </tr>
            ) : null}
            {filtered.map((tx) => (
              <tr
                key={tx.id}
                onClick={() => setSelectedTx(tx)}
                className="cursor-pointer transition-colors hover:bg-surface-secondary/50"
              >
                <td className="px-4 py-3 text-xs text-muted">{tx.date}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{tx.merchant}</div>
                  <div className="text-xs text-muted">{tx.reference}</div>
                </td>
                <td className="px-4 py-3 text-xs text-foreground">{tx.category}</td>
                <td className="px-4 py-3 text-xs text-muted">{tx.account}</td>
                <td className="px-4 py-3">
                  <Chip size="sm" variant="soft" color={statusColor[tx.status]}>
                    {tx.status}
                  </Chip>
                </td>
                <td className="px-4 py-3 text-right text-xs font-semibold text-foreground">
                  {tx.type === "income" ? "+" : "-"}
                  {formatUsd(tx.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet
        open={Boolean(selectedTx)}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
        title={selectedTx?.merchant ?? "Transaction"}
      >
        {selectedTx ? (
          <div className="flex flex-col gap-3 text-sm">
            <div className="rounded-xl border border-border bg-surface-secondary/50 p-4">
              <div className="text-xs text-muted">Amount</div>
              <div className="mt-1 text-2xl font-semibold text-foreground">
                {selectedTx.type === "income" ? "+" : "-"}
                {formatUsd(selectedTx.amount)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-muted">Date</div>
                <div className="mt-0.5 font-medium text-foreground">{selectedTx.date}</div>
              </div>
              <div>
                <div className="text-muted">Status</div>
                <div className="mt-0.5 font-medium text-foreground">{selectedTx.status}</div>
              </div>
              <div>
                <div className="text-muted">Category</div>
                <div className="mt-0.5 font-medium text-foreground">{selectedTx.category}</div>
              </div>
              <div>
                <div className="text-muted">Reference</div>
                <div className="mt-0.5 font-medium text-foreground">{selectedTx.reference}</div>
              </div>
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
