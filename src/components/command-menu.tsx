import { useEffect, useMemo, useRef, useState, useId, type ReactNode } from "react";

export interface CommandMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  group?: string;
  description?: string;
  keywords?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandMenuItem[];
  label?: string;
  placeholder?: string;
  emptyMessage?: string;
}

/** App-agnostic command menu; consumers provide all commands and execution behavior. */
export function CommandMenu({
  open,
  onOpenChange,
  items,
  label = "Command menu",
  placeholder = "Search commands…",
  emptyMessage = "No matching commands.",
}: CommandMenuProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const listId = useId();
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return items.filter((item) => !item.disabled && (!needle || `${item.label} ${item.description ?? ""} ${item.keywords ?? ""} ${item.group ?? ""}`.toLocaleLowerCase().includes(needle)));
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();
    return () => openerRef.current?.focus();
  }, [open]);

  function close() {
    onOpenChange(false);
    setQuery("");
  }

  function select(item: CommandMenuItem) {
    item.onSelect();
    close();
  }

  if (!open) return null;
  const activeIndex = Math.min(active, Math.max(0, filtered.length - 1));
  const groups = [...new Set(filtered.map((item) => item.group ?? "Commands"))];
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" onKeyDown={(event) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key === "ArrowDown") { event.preventDefault(); setActive(filtered.length ? (activeIndex + 1) % filtered.length : 0); }
      if (event.key === "ArrowUp") { event.preventDefault(); setActive(filtered.length ? (activeIndex - 1 + filtered.length) % filtered.length : 0); }
      if (event.key === "Enter" && filtered[activeIndex]) { event.preventDefault(); select(filtered[activeIndex]); }
      if (event.key === "Tab") { event.preventDefault(); inputRef.current?.focus(); }
    }}>
      <button type="button" tabIndex={-1} aria-label="Close command menu" className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-sm" onClick={close} />
      <section role="dialog" aria-modal="true" aria-label={label} className="card-surface relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-overlay shadow-2xl">
        <div className="border-b border-border/70 px-4 py-3">
          <input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setActive(0); }} placeholder={placeholder} aria-label="Search commands" role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-activedescendant={filtered[activeIndex] ? `command-item-${filtered[activeIndex].id}` : undefined} className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder" />
        </div>
        <div id={listId} role="listbox" aria-label={label} className="max-h-[52vh] overflow-y-auto p-2">
          {!filtered.length && <p className="px-3 py-8 text-center text-sm text-muted">{emptyMessage}</p>}
          {groups.map((group) => <div key={group} role="group" aria-label={group} className="mb-1.5">
            <p aria-hidden="true" className="px-2 py-1 text-xs font-medium uppercase tracking-wider text-muted">{group}</p>
            {filtered.filter((item) => (item.group ?? "Commands") === group).map((item) => {
              const index = filtered.indexOf(item);
              const selected = index === activeIndex;
              return <button key={item.id} id={`command-item-${item.id}`} type="button" role="option" aria-selected={selected} tabIndex={-1} data-index={index} onMouseEnter={() => setActive(index)} onClick={() => select(item)} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm ${selected ? "bg-accent-soft text-accent-soft-foreground" : "text-foreground"}`}>
                {item.icon && <span aria-hidden="true" className="shrink-0">{item.icon}</span>}
                <span className="min-w-0 flex-1"><span className="block truncate">{item.label}</span>{item.description && <span className="block truncate text-xs text-muted">{item.description}</span>}</span>
                {selected && <span aria-hidden="true" className="text-xs text-muted">↵</span>}
              </button>;
            })}
          </div>)}
        </div>
        <div className="flex items-center justify-between border-t border-border/70 px-4 py-2 text-xs text-muted"><span>↑↓ navigate · ↵ select · Esc close</span><span>{filtered.length} results</span></div>
      </section>
    </div>
  );
}
