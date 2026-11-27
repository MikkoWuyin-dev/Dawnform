import {
  Archive,
  FileText,
  Inbox,
  Send as SendIcon,
  Star,
  SquarePen,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { Button, cn } from "@heroui/react";
import { NavLink } from "react-router-dom";
import { FOLDER_LABELS, type MailFolderId } from "../../data/mail";
import {
  openComposer,
  resetMailbox,
  threadsForFolder,
  unreadInFolder,
  useMailState,
} from "../../lib/mail-store";

const folders: { id: MailFolderId; icon: LucideIcon }[] = [
  { id: "inbox", icon: Inbox },
  { id: "starred", icon: Star },
  { id: "sent", icon: SendIcon },
  { id: "drafts", icon: FileText },
  { id: "archive", icon: Archive },
  { id: "trash", icon: Trash2 },
];

export function MailFolderNav({
  activeFolder,
  onNavigate,
}: {
  activeFolder: MailFolderId;
  /** Called after a folder is chosen or compose opens — used to close the mobile sheet. */
  onNavigate?: () => void;
}) {
  const { threads } = useMailState();

  return (
    <div className="flex h-full flex-col gap-4 p-2">
      <Button
        variant="primary"
        className="justify-start gap-2"
        onPress={() => {
          openComposer({ mode: "new" });
          onNavigate?.();
        }}
      >
        <SquarePen className="size-4" />
        Compose
      </Button>

      <nav aria-label="Mail folders" className="flex flex-col gap-0.5">
        {folders.map(({ id, icon: Icon }) => {
          const count =
            id === "drafts"
              ? threadsForFolder(threads, "drafts").length
              : unreadInFolder(threads, id);
          const showBadge = id === "inbox" || id === "drafts";
          return (
            <NavLink
              key={id}
              to={`/mail/${id}`}
              onClick={onNavigate}
              aria-current={activeFolder === id ? "page" : undefined}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                  isActive || activeFolder === id
                    ? "bg-surface-secondary font-medium text-foreground"
                    : "text-muted hover:bg-surface-secondary/60 hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      "size-4",
                      (isActive || activeFolder === id) && "text-accent-text",
                    )}
                    strokeWidth={1.9}
                  />
                  <span className="truncate">{FOLDER_LABELS[id]}</span>
                  {showBadge && count > 0 && (
                    <span className="ml-auto rounded-full bg-accent-soft px-1.5 py-0.5 text-xs font-semibold tabular-nums text-accent-soft-foreground">
                      {count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto px-3 text-xs leading-relaxed text-muted">
        <p>Mock mailbox — nothing you send or delete leaves this device.</p>
        <button
          type="button"
          onClick={() => {
            resetMailbox();
            onNavigate?.();
          }}
          className="mt-1 font-medium text-muted underline underline-offset-2 transition-colors hover:text-foreground"
        >
          Reset demo data
        </button>
      </div>
    </div>
  );
}
