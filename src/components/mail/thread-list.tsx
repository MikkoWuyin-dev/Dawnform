import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Archive,
  CheckCheck,
  FileText,
  Inbox,
  MailOpen,
  PanelLeft,
  Search,
  SquarePen,
  Star,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button, cn } from "@heroui/react";
import {
  FOLDER_LABELS,
  counterpartOf,
  listTimestamp,
  threadSnippet,
  type MailFolderId,
  type MailThread,
} from "../../data/mail";
import { markFolderRead, openComposer, toggleStar } from "../../lib/mail-store";
import { PersonAvatar } from "../person-avatar";

const emptyStates: Record<MailFolderId, { icon: LucideIcon; title: string; hint: string }> = {
  inbox: {
    icon: Inbox,
    title: "No conversations here",
    hint: "When new messages land, they'll show up in this folder.",
  },
  starred: {
    icon: Star,
    title: "Nothing starred yet",
    hint: "Star a message to pin it here, from any folder.",
  },
  sent: {
    icon: MailOpen,
    title: "Nothing sent yet",
    hint: "Messages you send will appear here.",
  },
  drafts: {
    icon: FileText,
    title: "No drafts",
    hint: "Start a new message — your drafts will wait for you here.",
  },
  archive: {
    icon: Archive,
    title: "Nothing archived",
    hint: "Archive a conversation to tidy your inbox without deleting it.",
  },
  trash: {
    icon: Trash2,
    title: "No conversations here",
    hint: "When messages land in trash, they'll show up here.",
  },
};

export function ThreadList({
  folder,
  threads,
  activeThreadId,
  onOpenFolders,
  onOpenDraft,
}: {
  folder: MailFolderId;
  threads: MailThread[];
  activeThreadId?: string;
  onOpenFolders: () => void;
  onOpenDraft: (thread: MailThread) => void;
}) {
  const navigate = useNavigate();
  const { folder: folderParam } = useParams();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => {
      const counterpart = counterpartOf(t);
      const haystack = [
        counterpart.name,
        counterpart.email,
        t.subject,
        threadSnippet(t),
        ...t.messages.flatMap((m) => m.paragraphs),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [threads, query]);

  const openRow = (thread: MailThread) => {
    if (thread.folder === "drafts") {
      onOpenDraft(thread);
      return;
    }
    navigate(`/mail/${folderParam ?? folder}/${thread.id}`);
  };

  const empty = emptyStates[folder];
  const EmptyIcon = empty.icon;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* header */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2.5 sm:px-4">
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label="Open folder list"
          className="xl:hidden"
          onPress={onOpenFolders}
        >
          <PanelLeft className="size-4" />
        </Button>
        <h2 className="text-sm font-semibold tracking-tight">{FOLDER_LABELS[folder]}</h2>
        <span className="text-xs tabular-nums text-muted">{filtered.length}</span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            size="sm"
            variant="secondary"
            aria-label="Compose new message"
            className="xl:hidden"
            onPress={() => openComposer({ mode: "new" })}
          >
            <SquarePen className="size-3.5" />
            Compose
          </Button>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={`Mark all in ${FOLDER_LABELS[folder]} as read`}
            onPress={() => markFolderRead(folder)}
          >
            <CheckCheck className="size-4" />
          </Button>
        </div>
      </div>

      {/* search */}
      <div className="shrink-0 border-b border-border/70 px-3 py-2">
        <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-field px-3 py-1.5">
          <Search className="size-3.5 shrink-0 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${FOLDER_LABELS[folder].toLowerCase()}`}
            aria-label={`Search ${FOLDER_LABELS[folder].toLowerCase()}`}
            className="w-full bg-transparent text-sm outline-none placeholder:text-field-placeholder"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="rounded p-0.5 text-muted transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* rows */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <EmptyIcon className="size-7 text-muted" strokeWidth={1.5} />
            <p className="text-sm font-medium">{query ? "No matches" : empty.title}</p>
            <p className="max-w-52 text-xs leading-relaxed text-muted">
              {query ? `Nothing in ${FOLDER_LABELS[folder].toLowerCase()} matches “${query.trim()}”.` : empty.hint}
            </p>
          </div>
        ) : (
          <ul>
            {filtered.map((thread) => {
              const isDraft = thread.folder === "drafts";
              const counterpart = counterpartOf(thread);
              const time = listTimestamp(
                thread.messages[thread.messages.length - 1]?.timestamp ?? "",
              );
              const isActive = thread.id === activeThreadId;
              const unread = thread.unread;
              return (
                <li
                  key={thread.id}
                  className={cn(
                    "flex items-stretch border-b border-border/60 transition-colors",
                    isActive ? "bg-surface-secondary" : "hover:bg-surface-secondary/60",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => openRow(thread)}
                    aria-current={isActive ? "true" : undefined}
                    className="flex min-w-0 flex-1 items-start gap-3 px-3 py-3 text-left sm:px-4"
                  >
                    <PersonAvatar person={counterpart} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "truncate text-[13px]",
                            unread ? "font-semibold text-foreground" : "text-foreground/90",
                          )}
                        >
                          {isDraft
                            ? `To: ${thread.draftTo || "(no recipient)"}`
                            : thread.folder === "sent"
                              ? `To: ${counterpart.name}`
                              : counterpart.name}
                        </span>
                        <span className="ml-auto flex shrink-0 items-center gap-1.5">
                          {unread && <span aria-label="Unread" className="size-2 rounded-full bg-accent" />}
                          <time className="text-xs tabular-nums text-muted">{time}</time>
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5">
                        {isDraft && (
                          <span className="shrink-0 rounded-md bg-warning-soft px-1.5 py-px text-xs font-semibold uppercase tracking-wide text-warning-soft-foreground">
                            Draft
                          </span>
                        )}
                        <span
                          className={cn(
                            "truncate text-[13px]",
                            unread ? "font-semibold text-foreground" : "text-foreground/85",
                          )}
                        >
                          {thread.subject}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {threadSnippet(thread)}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center pr-2">
                    <button
                      type="button"
                      aria-label={thread.starred ? "Unstar conversation" : "Star conversation"}
                      aria-pressed={thread.starred}
                      onClick={() => toggleStar(thread.id)}
                      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-tertiary hover:text-foreground"
                    >
                      <Star
                        className={cn(
                          "size-4",
                          thread.starred && "fill-accent text-accent-text",
                        )}
                        strokeWidth={1.8}
                      />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

    </div>
  );
}
