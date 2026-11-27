import { useSyncExternalStore } from "react";
import {
  INITIAL_ACCOUNTS,
  INITIAL_ACTIVITIES,
  INITIAL_CONTACTS,
  INITIAL_DEALS,
  type Account,
  type Contact,
  type CrmActivity,
  type Deal,
  type DealStage,
  type ForecastCategory,
} from "../data/crm";

const STORAGE_KEY = "dawnform-crm-v2";

export type CrmState = {
  version: 1;
  deals: Deal[];
  accounts: Account[];
  contacts: Contact[];
  activities: CrmActivity[];
};

function defaultState(): CrmState {
  return {
    version: 1,
    deals: INITIAL_DEALS,
    accounts: INITIAL_ACCOUNTS,
    contacts: INITIAL_CONTACTS,
    activities: INITIAL_ACTIVITIES,
  };
}

function loadState(): CrmState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<CrmState>;
    if (parsed.version !== 1 || !Array.isArray(parsed.deals) || !Array.isArray(parsed.accounts)) {
      return defaultState();
    }
    return {
      version: 1,
      deals: parsed.deals,
      accounts: parsed.accounts,
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : INITIAL_CONTACTS,
      activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_ACTIVITIES,
    };
  } catch {
    return defaultState();
  }
}

let state: CrmState = loadState();
const listeners = new Set<() => void>();

function emit() {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore quota errors
  }
  for (const listener of listeners) listener();
}

export function useCrmState(): CrmState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

export function moveDealStage(dealId: string, stage: DealStage) {
  state = {
    ...state,
    deals: state.deals.map((d) =>
      d.id === dealId
        ? {
            ...d,
            stage,
            daysInStage: 0,
            probability: stage === "won" ? 100 : stage === "lost" ? 0 : d.probability,
          }
        : d,
    ),
  };
  emit();
}

export function createDeal(input: {
  title: string;
  accountName: string;
  ownerName: string;
  value: number;
  stage: DealStage;
  forecast: ForecastCategory;
  closeDate: string;
  notes?: string;
}) {
  const matchedAccount = state.accounts.find(
    (a) => a.name.toLowerCase() === input.accountName.trim().toLowerCase(),
  );
  const newDeal: Deal = {
    id: `deal-${Date.now()}`,
    title: input.title.trim(),
    accountId: matchedAccount?.id ?? "acc-custom",
    accountName: input.accountName.trim(),
    domain: matchedAccount?.domain ?? `${input.accountName.trim().toLowerCase().replace(/\s+/g, "")}.com`,
    ownerName: input.ownerName.trim() || "Maya Chen",
    value: Math.max(1, Math.round(input.value)),
    probability: input.stage === "won" ? 100 : input.stage === "lost" ? 0 : 50,
    stage: input.stage,
    forecast: input.forecast,
    closeDate: input.closeDate.trim() || "Nov 28",
    daysInStage: 0,
    notes: input.notes?.trim() ?? "",
  };
  state = { ...state, deals: [newDeal, ...state.deals] };
  emit();
  return newDeal;
}

export function updateDeal(dealId: string, patch: Partial<Deal>) {
  state = {
    ...state,
    deals: state.deals.map((d) => (d.id === dealId ? { ...d, ...patch } : d)),
  };
  emit();
}

export function deleteDeal(dealId: string) {
  state = {
    ...state,
    deals: state.deals.filter((d) => d.id !== dealId),
  };
  emit();
}

export function createContact(input: {
  name: string;
  email: string;
  jobTitle: string;
  accountName: string;
  phone?: string;
}) {
  const matchedAccount = state.accounts.find(
    (a) => a.name.toLowerCase() === input.accountName.trim().toLowerCase(),
  );
  const newContact: Contact = {
    id: `con-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim(),
    jobTitle: input.jobTitle.trim() || "Stakeholder",
    accountId: matchedAccount?.id ?? "acc-custom",
    accountName: input.accountName.trim(),
    domain: matchedAccount?.domain ?? `${input.accountName.trim().toLowerCase().replace(/\s+/g, "")}.com`,
    lastInteraction: "Today",
    phone: input.phone?.trim() || "+1 (415) 555-0100",
  };
  state = { ...state, contacts: [newContact, ...state.contacts] };
  emit();
  return newContact;
}

export function deleteContact(contactId: string) {
  state = {
    ...state,
    contacts: state.contacts.filter((c) => c.id !== contactId),
  };
  emit();
}

export function logAccountActivity(input: {
  accountId: string;
  type: CrmActivity["type"];
  title: string;
  summary: string;
  actor?: string;
}) {
  const entry: CrmActivity = {
    id: `act-${Date.now()}`,
    accountId: input.accountId,
    type: input.type,
    title: input.title.trim(),
    actor: input.actor ?? "Nadia",
    timestamp: "Just now",
    summary: input.summary.trim(),
  };
  state = { ...state, activities: [entry, ...state.activities] };
  emit();
  return entry;
}

export function resetCrmDemo() {
  state = defaultState();
  emit();
}
