import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Building2, Kanban, Mail, Phone, Plus, RotateCcw, Trash2, Users } from "lucide-react";
import { Button, Chip } from "@heroui/react";
import {
  DEAL_STAGES,
  formatCurrencyK,
  type Account,
  type Contact,
  type CrmActivity,
  type DealStage,
  type ForecastCategory,
} from "../data/crm";
import {
  createContact,
  createDeal,
  deleteContact,
  deleteDeal,
  logAccountActivity,
  moveDealStage,
  resetCrmDemo,
  updateDeal,
  useCrmState,
} from "../lib/crm-store";
import { Sheet } from "../components/sheet";
import { PipelineOverview } from "../components/crm/pipeline-overview";
import { DealsBoard } from "../components/crm/deals-board";
import { ContactsView } from "../components/crm/contacts-view";
import { AccountsView } from "../components/crm/accounts-view";

export type CrmView = "pipeline" | "deals" | "contacts" | "accounts";

const tabs: { id: CrmView; to: string; label: string }[] = [
  { id: "pipeline", to: "/crm", label: "Pipeline" },
  { id: "deals", to: "/crm/deals", label: "Deals" },
  { id: "contacts", to: "/crm/contacts", label: "Contacts" },
  { id: "accounts", to: "/crm/accounts", label: "Accounts" },
];

export default function CrmPage({ view = "pipeline" }: { view?: CrmView }) {
  const { deals, contacts, activities } = useCrmState();

  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const [createDealOpen, setCreateDealOpen] = useState(false);
  const [newDealTitle, setNewDealTitle] = useState("");
  const [newDealAccount, setNewDealAccount] = useState("Northwind Labs");
  const [newDealOwner, setNewDealOwner] = useState("Maya Chen");
  const [newDealValue, setNewDealValue] = useState("250");
  const [newDealStage, setNewDealStage] = useState<DealStage>("lead");
  const [newDealForecast, setNewDealForecast] = useState<ForecastCategory>("Pipeline");
  const [newDealCloseDate, setNewDealCloseDate] = useState("Nov 28");

  const [createContactOpen, setCreateContactOpen] = useState(false);
  const [newContactName, setNewContactName] = useState("");
  const [newContactEmail, setNewContactEmail] = useState("");
  const [newContactTitle, setNewContactTitle] = useState("");
  const [newContactAccount, setNewContactAccount] = useState("Fabrikam Pay");

  const [activityType, setActivityType] = useState<CrmActivity["type"]>("note");
  const [activityTitle, setActivityTitle] = useState("");
  const [activitySummary, setActivitySummary] = useState("");

  const selectedDeal = deals.find((d) => d.id === selectedDealId) ?? null;

  const openCreateDeal = (stage: DealStage = "lead") => {
    setNewDealStage(stage);
    setNewDealTitle("");
    setCreateDealOpen(true);
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealTitle.trim()) return;
    createDeal({
      title: newDealTitle,
      accountName: newDealAccount,
      ownerName: newDealOwner,
      value: Number(newDealValue) || 150,
      stage: newDealStage,
      forecast: newDealForecast,
      closeDate: newDealCloseDate,
    });
    setCreateDealOpen(false);
  };

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactEmail.trim()) return;
    createContact({
      name: newContactName,
      email: newContactEmail,
      jobTitle: newContactTitle,
      accountName: newContactAccount,
    });
    setNewContactName("");
    setNewContactEmail("");
    setNewContactTitle("");
    setCreateContactOpen(false);
  };

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || !activityTitle.trim()) return;
    logAccountActivity({
      accountId: selectedAccount.id,
      type: activityType,
      title: activityTitle,
      summary: activitySummary || "Logged from CRM account profile.",
    });
    setActivityTitle("");
    setActivitySummary("");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <nav aria-label="CRM sections" className="flex flex-wrap items-center gap-1">
          {tabs.map((tab) => {
            const active = view === tab.id;
            return (
              <NavLink
                key={tab.id}
                to={tab.to}
                end={tab.to === "/crm"}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-foreground text-background"
                    : "text-muted hover:bg-surface-secondary hover:text-foreground"
                }`}
              >
                {tab.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onPress={resetCrmDemo}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset demo data
          </Button>
          <Button size="sm" variant="primary" onPress={() => openCreateDeal("lead")}>
            <Plus className="h-3.5 w-3.5" />
            New deal
          </Button>
        </div>
      </div>

      {view === "pipeline" ? (
        <PipelineOverview
          onSelectAccount={(acc) => setSelectedAccount(acc)}
          onSelectDeal={(deal) => setSelectedDealId(deal.id)}
        />
      ) : null}

      {view === "deals" ? (
        <DealsBoard
          onSelectDeal={(deal) => setSelectedDealId(deal.id)}
          onCreateDeal={(stage) => openCreateDeal(stage)}
        />
      ) : null}

      {view === "contacts" ? (
        <ContactsView
          onSelectContact={(c) => setSelectedContact(c)}
          onCreateContact={() => setCreateContactOpen(true)}
        />
      ) : null}

      {view === "accounts" ? (
        <AccountsView onSelectAccount={(acc) => setSelectedAccount(acc)} />
      ) : null}

      <p className="text-xs text-muted">
        CRM demo workspace · Changes are saved locally in your browser (`dawnform-crm-v2`) and never sent externally.
      </p>

      {/* Account Profile Sheet */}
      <Sheet
        open={Boolean(selectedAccount)}
        onOpenChange={(open) => {
          if (!open) setSelectedAccount(null);
        }}
        title={selectedAccount?.name ?? "Account"}
      >
        {selectedAccount ? (
          <div className="flex flex-col gap-5">
            <p className="-mt-2 text-xs text-muted">
              {selectedAccount.domain} · {selectedAccount.headquarters} · {selectedAccount.employees} employees
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-border bg-surface-secondary/50 p-3">
                <div className="text-xs text-muted">Pipeline</div>
                <div className="mt-0.5 text-base font-semibold text-foreground">
                  {formatCurrencyK(selectedAccount.pipelineValue)}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-secondary/50 p-3">
                <div className="text-xs text-muted">Open deals</div>
                <div className="mt-0.5 text-base font-semibold text-foreground">
                  {selectedAccount.openDeals}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-secondary/50 p-3">
                <div className="text-xs text-muted">Win prob</div>
                <div className="mt-0.5 text-base font-semibold text-foreground">
                  {selectedAccount.winProbability}%
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                <Kanban className="h-3.5 w-3.5" />
                Account Deals
              </h4>
              <div className="flex flex-col gap-2">
                {deals
                  .filter((d) => d.accountName === selectedAccount.name)
                  .map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedAccount(null);
                        setSelectedDealId(d.id);
                      }}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 text-left hover:bg-surface-secondary/50"
                    >
                      <div>
                        <div className="text-sm font-medium text-foreground">{d.title}</div>
                        <div className="text-xs text-muted capitalize">{d.stage} · {d.ownerName}</div>
                      </div>
                      <span className="text-sm font-semibold text-foreground">{formatCurrencyK(d.value)}</span>
                    </button>
                  ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                <Users className="h-3.5 w-3.5" />
                Contacts
              </h4>
              <div className="flex flex-col gap-1.5">
                {contacts
                  .filter((c) => c.accountName === selectedAccount.name)
                  .map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-foreground">{c.name}</div>
                        <div className="text-muted">{c.jobTitle}</div>
                      </div>
                      <span className="text-muted">{c.email}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                <Building2 className="h-3.5 w-3.5" />
                Activity Timeline
              </h4>
              <form onSubmit={handleLogActivity} className="mb-3 flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary/40 p-3">
                <div className="flex gap-2">
                  <select
                    aria-label="Activity type"
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as CrmActivity["type"])}
                    className="h-8 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
                  >
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                    <option value="meeting">Meeting</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Activity title"
                    value={activityTitle}
                    onChange={(e) => setActivityTitle(e.target.value)}
                    placeholder="Log a call, meeting, or note..."
                    className="h-8 flex-1 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground placeholder:text-muted"
                  />
                </div>
                <input
                  type="text"
                  aria-label="Activity summary"
                  value={activitySummary}
                  onChange={(e) => setActivitySummary(e.target.value)}
                  placeholder="Optional summary..."
                  className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground placeholder:text-muted"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="primary">
                    Log activity
                  </Button>
                </div>
              </form>

              <div className="flex flex-col gap-2">
                {activities
                  .filter((a) => a.accountId === selectedAccount.id)
                  .map((act) => (
                    <div key={act.id} className="rounded-xl border border-border bg-surface p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <Chip size="sm" variant="soft">
                            {act.type}
                          </Chip>
                          <span>{act.title}</span>
                        </div>
                        <span className="text-muted">{act.timestamp}</span>
                      </div>
                      <p className="mt-1 text-muted">{act.summary}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        ) : null}
      </Sheet>

      {/* Deal Detail Sheet */}
      <Sheet
        open={Boolean(selectedDeal)}
        onOpenChange={(open) => {
          if (!open) setSelectedDealId(null);
        }}
        title={selectedDeal?.title ?? "Opportunity"}
      >
        {selectedDeal ? (
          <div className="flex flex-col gap-4">
            <p className="-mt-2 text-xs text-muted">
              {selectedDeal.accountName} · {selectedDeal.ownerName}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">Stage</label>
                <select
                  aria-label="Deal stage"
                  value={selectedDeal.stage}
                  onChange={(e) => moveDealStage(selectedDeal.id, e.target.value as DealStage)}
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {DEAL_STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">Value ($K)</label>
                <input
                  type="number"
                  aria-label="Deal value"
                  value={selectedDeal.value}
                  onChange={(e) =>
                    updateDeal(selectedDeal.id, { value: Math.max(1, Number(e.target.value) || 0) })
                  }
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Notes</label>
              <textarea
                aria-label="Deal notes"
                rows={4}
                value={selectedDeal.notes}
                onChange={(e) => updateDeal(selectedDeal.id, { notes: e.target.value })}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-foreground"
              />
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <Button
                size="sm"
                variant="danger-soft"
                onPress={() => {
                  deleteDeal(selectedDeal.id);
                  setSelectedDealId(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete opportunity
              </Button>
              <Button size="sm" variant="primary" onPress={() => setSelectedDealId(null)}>
                Done
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>

      {/* Create Deal Sheet */}
      <Sheet
        open={createDealOpen}
        onOpenChange={setCreateDealOpen}
        title="Create opportunity"
      >
        <form onSubmit={handleCreateDeal} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Opportunity title</label>
            <input
              type="text"
              required
              aria-label="Opportunity title"
              value={newDealTitle}
              onChange={(e) => setNewDealTitle(e.target.value)}
              placeholder="e.g. Enterprise platform expansion"
              className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Account</label>
              <input
                type="text"
                aria-label="Opportunity account"
                value={newDealAccount}
                onChange={(e) => setNewDealAccount(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Value ($K)</label>
              <input
                type="number"
                aria-label="Opportunity value"
                value={newDealValue}
                onChange={(e) => setNewDealValue(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Stage</label>
              <select
                aria-label="Opportunity stage"
                value={newDealStage}
                onChange={(e) => setNewDealStage(e.target.value as DealStage)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Forecast</label>
              <select
                aria-label="Opportunity forecast"
                value={newDealForecast}
                onChange={(e) => setNewDealForecast(e.target.value as ForecastCategory)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              >
                <option value="Pipeline">Pipeline</option>
                <option value="Best case">Best case</option>
                <option value="Commit">Commit</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Owner</label>
              <input
                type="text"
                aria-label="Opportunity owner"
                value={newDealOwner}
                onChange={(e) => setNewDealOwner(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Close date</label>
              <input
                type="text"
                aria-label="Opportunity close date"
                value={newDealCloseDate}
                onChange={(e) => setNewDealCloseDate(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
              />
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" size="sm" variant="secondary" onPress={() => setCreateDealOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary">
              Create opportunity
            </Button>
          </div>
        </form>
      </Sheet>

      {/* Contact Detail Sheet */}
      <Sheet
        open={Boolean(selectedContact)}
        onOpenChange={(open) => {
          if (!open) setSelectedContact(null);
        }}
        title={selectedContact?.name ?? "Contact"}
      >
        {selectedContact ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary/50 p-3 text-sm">
              <div className="flex items-center gap-2 text-foreground">
                <Mail className="h-4 w-4 text-muted" />
                <span>{selectedContact.email}</span>
              </div>
              <div className="flex items-center gap-2 text-foreground">
                <Phone className="h-4 w-4 text-muted" />
                <span>{selectedContact.phone}</span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <Button
                size="sm"
                variant="danger-soft"
                onPress={() => {
                  deleteContact(selectedContact.id);
                  setSelectedContact(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete contact
              </Button>
              <Button size="sm" variant="primary" onPress={() => setSelectedContact(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>

      {/* Create Contact Sheet */}
      <Sheet
        open={createContactOpen}
        onOpenChange={setCreateContactOpen}
        title="Add contact"
      >
        <form onSubmit={handleCreateContact} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Full name</label>
            <input
              type="text"
              required
              aria-label="Contact name"
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="e.g. Elena Rostova"
              className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Email</label>
            <input
              type="email"
              required
              aria-label="Contact email"
              value={newContactEmail}
              onChange={(e) => setNewContactEmail(e.target.value)}
              placeholder="elena@fabrikam.example"
              className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Job title</label>
            <input
              type="text"
              aria-label="Contact job title"
              value={newContactTitle}
              onChange={(e) => setNewContactTitle(e.target.value)}
              placeholder="VP, Engineering"
              className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Account</label>
            <input
              type="text"
              aria-label="Contact account"
              value={newContactAccount}
              onChange={(e) => setNewContactAccount(e.target.value)}
              className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground"
            />
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" size="sm" variant="secondary" onPress={() => setCreateContactOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary">
              Add contact
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
