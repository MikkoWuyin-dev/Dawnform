import { EmptyState } from "../widgets";
import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { Button, Chip, Dropdown } from "@heroui/react";
import { formatCurrencyK, toCrmPerson, type Account } from "../../data/crm";
import { useCrmState } from "../../lib/crm-store";
import { downloadCsv } from "../../lib/csv";
import { PersonAvatar } from "../person-avatar";

type SortKey = "pipelineValue" | "winProbability" | "openDeals";

export function AccountsView({
  onSelectAccount,
}: {
  onSelectAccount: (account: Account) => void;
}) {
  const { accounts } = useCrmState();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("pipelineValue");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? accounts.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.domain.toLowerCase().includes(q) ||
            a.ownerName.toLowerCase().includes(q) ||
            a.industry.some((ind) => ind.toLowerCase().includes(q)),
        )
      : accounts;
    return [...list].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [accounts, query, sortBy]);

  const handleExport = () => {
    downloadCsv(
      "crm-accounts.csv",
      ["Account", "Domain", "Industry", "Owner", "Open deals", "Pipeline value ($K)", "Win probability (%)", "Last interaction"],
      filtered.map((a) => [
        a.name,
        a.domain,
        a.industry.join(" / "),
        a.ownerName,
        a.openDeals,
        a.pipelineValue,
        a.winProbability,
        a.lastInteraction,
      ]),
    );
  };

  const sortLabels: Record<SortKey, string> = {
    pipelineValue: "Pipeline value",
    winProbability: "Win probability",
    openDeals: "Open deals",
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            aria-label="Search accounts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter accounts, industries, owners..."
            className="h-9 w-full rounded-xl border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Dropdown.Root>
            <Dropdown.Trigger className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-secondary">
              Sort: {sortLabels[sortBy]}
            </Dropdown.Trigger>
            <Dropdown.Popover placement="bottom end">
              <Dropdown.Menu
                aria-label="Sort accounts"
                onAction={(key) => setSortBy(String(key) as SortKey)}
              >
                <Dropdown.Item key="pipelineValue" id="pipelineValue" textValue="Pipeline value">
                  Pipeline value
                </Dropdown.Item>
                <Dropdown.Item key="winProbability" id="winProbability" textValue="Win probability">
                  Win probability
                </Dropdown.Item>
                <Dropdown.Item key="openDeals" id="openDeals" textValue="Open deals">
                  Open deals
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown.Root>

          <Button size="sm" variant="secondary" onPress={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs font-medium text-muted">
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Industry</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3 text-right">Open deals</th>
              <th className="px-4 py-3 text-right">Pipeline value</th>
              <th className="px-4 py-3 text-right">Win probability</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Last interaction</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((acc) => {
              const maxAct = Math.max(...acc.activitySeries, 1);
              return (
                <tr
                  key={acc.id}
                  onClick={() => onSelectAccount(acc)}
                  className="cursor-pointer transition-colors hover:bg-surface-secondary/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-secondary text-xs font-semibold text-foreground">
                        {acc.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">{acc.name}</div>
                        <div className="text-xs text-muted">{acc.domain}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {acc.industry.slice(0, 2).map((ind) => (
                        <Chip key={ind} size="sm" variant="soft">
                          {ind}
                        </Chip>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <PersonAvatar person={toCrmPerson(acc.ownerName)} size="sm" />
                      <span className="text-xs text-foreground">{acc.ownerName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-foreground">
                    {acc.openDeals}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-semibold text-foreground">
                    {formatCurrencyK(acc.pipelineValue)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-foreground">
                    {acc.winProbability}%
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex h-5 items-end gap-0.5" aria-hidden="true">
                      {acc.activitySeries.map((val, idx) => (
                        <span
                          key={idx}
                          className="w-1.5 rounded-xs"
                          style={{
                            height: `${Math.max(20, Math.round((val / maxAct) * 100))}%`,
                            background: "var(--chart-1)",
                          }}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{acc.lastInteraction}</td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-0">
                  <EmptyState
                    title={`No accounts match “${query.trim()}”`}
                    description={`${accounts.length} accounts here — try the owner name or a domain instead.`}
                    action={{ label: "Clear search", onPress: () => setQuery("") }}
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
