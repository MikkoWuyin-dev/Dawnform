import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { cn } from "@heroui/react";
import { isMailFolder, type MailFolderId, type MailThread } from "../data/mail";
import {
  openComposer,
  setThreadRead,
  threadsForFolder,
  useMailState,
} from "../lib/mail-store";
import { MailFolderNav } from "../components/mail/mail-folder-nav";
import { ThreadList } from "../components/mail/thread-list";
import { ThreadView } from "../components/mail/thread-view";
import { Composer } from "../components/mail/composer";
import { Sheet } from "../components/sheet";

export default function MailPage() {
  const { folder: rawFolder, threadId } = useParams();
  const { threads, flash } = useMailState();
  const [foldersOpen, setFoldersOpen] = useState(false);

  const folder: MailFolderId = isMailFolder(rawFolder) ? rawFolder : "inbox";
  const invalidFolder = Boolean(rawFolder) && !isMailFolder(rawFolder);

  const visible = useMemo(() => threadsForFolder(threads, folder), [threads, folder]);
  const activeThread = threadId ? threads.find((t) => t.id === threadId) : undefined;
  const notFound = Boolean(threadId) && !activeThread;

  // Opening a thread marks it read.
  const activeId = activeThread?.id;
  const activeUnread = activeThread?.unread;
  useEffect(() => {
    if (activeId && activeUnread) setThreadRead(activeId, true);
  }, [activeId, activeUnread]);

  if (invalidFolder) return <Navigate to="/mail/inbox" replace />;

  const openDraft = (thread: MailThread) =>
    openComposer({
      mode: "draft",
      draftId: thread.id,
      to: thread.draftTo ?? "",
      cc: thread.draftCc ?? "",
      bcc: thread.draftBcc ?? "",
      subject: thread.subject === "(no subject)" ? "" : thread.subject,
      body: (thread.messages[0]?.paragraphs ?? []).join("\n\n"),
      attachments: thread.messages[0]?.attachments ?? [],
    });

  return (
    <div>
      <div className="card-surface flex h-[calc(100dvh-7rem)] min-h-[320px] overflow-hidden rounded-2xl border border-border/70 bg-surface sm:h-[calc(100dvh-8rem)]">
        {/* folders — desktop rail (≥1280px) */}
        <aside aria-label="Mail folders" className="hidden w-56 shrink-0 flex-col border-r border-border/70 xl:flex">
          <MailFolderNav activeFolder={folder} />
        </aside>

        {/* list column */}
        <div
          className={cn(
            "w-full min-w-0 flex-col md:w-[340px] md:shrink-0 md:border-r md:border-border/70 lg:w-[360px]",
            threadId ? "hidden md:flex" : "flex",
          )}
        >
          <ThreadList
            folder={folder}
            threads={visible}
            activeThreadId={threadId}
            onOpenFolders={() => setFoldersOpen(true)}
            onOpenDraft={openDraft}
          />
        </div>

        {/* reading pane */}
        <div className={cn("min-w-0 flex-1 flex-col", threadId ? "flex" : "hidden md:flex")}>
          <ThreadView thread={activeThread} folder={folder} notFound={notFound} />
        </div>
      </div>

      {/* folders sheet for <xl screens */}
      <Sheet open={foldersOpen} onOpenChange={setFoldersOpen} side="left" title="Folders">
        <MailFolderNav activeFolder={folder} onNavigate={() => setFoldersOpen(false)} />
      </Sheet>

      <Composer />

      {/* flash snackbar */}
      {flash && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[45] -translate-x-1/2 rounded-xl border border-border bg-overlay px-4 py-2 text-sm font-medium text-foreground shadow-lg"
        >
          {flash}
        </div>
      )}
    </div>
  );
}
