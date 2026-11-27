import { EmptyState } from "../widgets";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@heroui/react";
import { toCrmPerson, type Contact } from "../../data/crm";
import { useCrmState } from "../../lib/crm-store";
import { PersonAvatar } from "../person-avatar";

export function ContactsView({
  onSelectContact,
  onCreateContact,
}: {
  onSelectContact: (contact: Contact) => void;
  onCreateContact: () => void;
}) {
  const { contacts } = useCrmState();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.accountName.toLowerCase().includes(q) ||
        c.jobTitle.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q),
    );
  }, [contacts, query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            aria-label="Search contacts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contacts, accounts, titles..."
            className="h-9 w-full rounded-xl border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>
        <Button size="sm" variant="primary" onPress={onCreateContact}>
          <Plus className="h-3.5 w-3.5" />
          Add contact
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs font-medium text-muted">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Last interaction</th>
              <th className="px-4 py-3">Job title</th>
              <th className="px-4 py-3">Email</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((contact) => (
              <tr
                key={contact.id}
                onClick={() => onSelectContact(contact)}
                className="cursor-pointer transition-colors hover:bg-surface-secondary/50"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <PersonAvatar person={toCrmPerson(contact.name, contact.email)} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">{contact.name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{contact.accountName}</div>
                  <div className="text-xs text-muted">{contact.domain}</div>
                </td>
                <td className="px-4 py-3 text-xs text-muted">{contact.lastInteraction}</td>
                <td className="px-4 py-3 text-xs text-foreground">{contact.jobTitle}</td>
                <td className="px-4 py-3 text-xs text-muted">{contact.email}</td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-0">
                  <EmptyState
                    title={`No contacts match “${query.trim()}”`}
                    description={`${contacts.length} contacts in this workspace, none of them match.`}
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
