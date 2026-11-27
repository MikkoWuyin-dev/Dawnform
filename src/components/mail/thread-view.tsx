import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  FileText,
  Forward,
  Inbox,
  Mail,
  MailOpen,
  Reply,
  Star,
  Trash2,
} from "lucide-react";
import { Button, cn } from "@heroui/react";
import {
  FOLDER_LABELS,
  fullTimestamp,
  type MailFolderId,
  type MailThread,
} from "../../data/mail";
import { currentUser } from "../../data/mock";
import {
  deleteThreadForever,
  moveThread,
  openComposer,
  setFlash,
  setThreadRead,
  toggleStar,
} from "../../lib/mail-store";
import { PersonAvatar } from "../person-avatar";

const quotedBody = (t: MailThread, index: number): string => {
  const m = t.messages[index];
  const quote = m.paragraphs.map((p) => `> ${p}`).join("\n");
  return `\n\nOn ${fullTimestamp(m.timestamp)}, ${m.from.name} wrote:\n${quote}`;
};

export function ThreadView({
  thread,
  folder,
  notFound,
}: {
  thread?: MailThread;
  folder: MailFolderId;
  /** True when a threadId was in the URL but no such thread exists. */
  notFound?: boolean;
}) {
  const navigate = useNavigate();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  /* ------------------------------ empty state ------------------------------ */
  if (!thread) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-surface-secondary">
          <Mail className="size-6 text-muted" strokeWidth={1.6} />
        </div>
        <p className="text-sm font-semibold">{notFound ? "Thread not found" : "Nothing open"}</p>
        <p className="max-w-60 text-xs leading-relaxed text-muted">
          {notFound
            ? "It may have been moved to trash or deleted."
            : `Pick a conversation from ${FOLDER_LABELS[folder].toLowerCase()} to read it here.`}
        </p>
        <p className="max-w-64 text-xs leading-relaxed text-muted/80">
          Mock mail client — nothing you do sends or deletes real messages.
        </p>
      </div>
    );
  }

  /* ------------------------------- actions -------------------------------- */
  const inTrash = thread.folder === "trash";
  const inArchive = thread.folder === "archive";
  const inSent = thread.folder === "sent" || thread.folder === "drafts";
  const anchorIndex = inSent
    ? thread.messages.length - 1
    : (() => {
        for (let i = thread.messages.length - 1; i >= 0; i -= 1) {
          if (thread.messages[i].from.id !== currentUser.id) return i;
        }
        return thread.messages.length - 1;
      })();

  const anchor = thread.messages[anchorIndex];
  const replyTo = inSent
    ? (anchor.to.split(",")[0] ?? "").trim()
    : anchor.from.email;
  const baseSubject = thread.subject.replace(/^(Re|Fwd):\s*/i, "");
  const quoted = quotedBody(thread, anchorIndex);

  const reply = () =>
    openComposer({
      mode: "reply",
      to: replyTo,
      cc: "",
      bcc: "",
      subject: `Re: ${baseSubject}`,
      body: quoted,
    });

  const forwardBody = `\n\n——— Forwarded message ———\nFrom: ${anchor.from.name} <${anchor.from.email}>\nDate: ${fullTimestamp(anchor.timestamp)}\nSubject: ${thread.subject}\n\n${anchor.paragraphs.join("\n\n")}`;

  const forward = () =>
    openComposer({
      mode: "forward",
      to: "",
      cc: "",
      bcc: "",
      subject: `Fwd: ${baseSubject}`,
      body: forwardBody,
    });

  const markUnread = () => {
    setThreadRead(thread.id, false);
    navigate(`/mail/${folder}`);
  };

  const moveTo = (target: "inbox" | "archive" | "trash") => {
    moveThread(thread.id, target);
    setFlash(
      target === "archive" ? "Conversation archived" : target === "trash" ? "Moved to trash" : "Moved to inbox",
    );
    navigate(`/mail/${folder}`);
  };

  const permanentlyDelete = () => {
    deleteThreadForever(thread.id);
    setFlash("Conversation deleted");
    navigate(`/mail/${folder}`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* header */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-border/70 px-3 py-2 sm:px-4">
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label="Back to list"
          className="md:hidden"
          onPress={() => navigate(`/mail/${folder}`)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-xs font-medium uppercase tracking-wider text-muted">
          {thread.messages.length} message{thread.messages.length === 1 ? "" : "s"}
        </span>
        <div className="ml-auto flex items-center gap-0.5">
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={thread.starred ? "Unstar conversation" : "Star conversation"}
            aria-pressed={thread.starred}
            onPress={() => toggleStar(thread.id)}
          >
            <Star className={cn("size-4", thread.starred && "fill-accent text-accent-text")} strokeWidth={1.8} />
          </Button>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label="Mark as unread"
            onPress={markUnread}
          >
            <MailOpen className="size-4" strokeWidth={1.8} />
          </Button>
          {inTrash ? (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Restore to inbox"
              onPress={() => moveTo("inbox")}
            >
              <ArchiveRestore className="size-4" strokeWidth={1.8} />
            </Button>
          ) : inArchive ? (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Move to inbox"
              onPress={() => moveTo("inbox")}
            >
              <Inbox className="size-4" strokeWidth={1.8} />
            </Button>
          ) : (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Archive conversation"
              onPress={() => moveTo("archive")}
            >
              <Archive className="size-4" strokeWidth={1.8} />
            </Button>
          )}
          {inTrash ? (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Delete forever"
              onPress={() => setConfirmingDelete(true)}
            >
              <Trash2 className="size-4 text-danger" strokeWidth={1.8} />
            </Button>
          ) : (
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="Move to trash"
              onPress={() => moveTo("trash")}
            >
              <Trash2 className="size-4" strokeWidth={1.8} />
            </Button>
          )}
        </div>
      </div>

      {/* delete-forever confirm strip */}
      {confirmingDelete && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-danger/30 bg-danger-soft px-4 py-2 text-xs text-danger-soft-foreground">
          <span className="font-medium">Delete this conversation forever? This can’t be undone.</span>
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" variant="ghost" onPress={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onPress={permanentlyDelete}>
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <h1 className="text-lg font-semibold leading-snug tracking-tight">{thread.subject}</h1>

        {thread.messages.map((message, index) => (
          <div key={message.id}>
            {index > 0 && <div className="my-5 border-t border-border/70" />}
            <div className="mt-4 flex items-start gap-3">
              <PersonAvatar person={message.from} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-semibold">{message.from.name}</span>
                  <span className="truncate text-xs text-muted">{message.from.email}</span>
                  <time className="ml-auto text-xs tabular-nums text-muted">
                    {fullTimestamp(message.timestamp)}
                  </time>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  to {message.to === "me" ? "me" : message.to}
                </p>
                <div className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-foreground/90">
                  {message.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                {message.attachments && message.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {message.attachments.map((att) => (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-surface-secondary px-2.5 py-1.5 text-xs"
                      >
                        <FileText className="size-3.5 text-muted" strokeWidth={1.8} />
                        <span className="max-w-44 truncate">{att.name}</span>
                        <span className="tabular-nums text-muted">{att.size}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* reply / forward */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-border/70 pt-4">
          <Button size="sm" variant="secondary" onPress={reply}>
            <Reply className="size-4" />
            Reply
          </Button>
          <Button size="sm" variant="secondary" onPress={forward}>
            <Forward className="size-4" />
            Forward
          </Button>
        </div>
      </div>
    </div>
  );
}
